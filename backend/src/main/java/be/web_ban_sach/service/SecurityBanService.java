package be.web_ban_sach.service;

import be.web_ban_sach.entity.IpBlacklist;
import be.web_ban_sach.entity.IpViolation;
import be.web_ban_sach.entity.enums.BanStatus;
import be.web_ban_sach.exception.ResourceNotFoundException;
import be.web_ban_sach.repository.IpBlacklistRepository;
import be.web_ban_sach.repository.IpViolationRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Động cơ phạt & quản lý danh sách đen IP thông minh đa cấp (Multi-tier Ban Engine).
 * - Cấp 1: Vi phạm > 100 req/min -> Ghi nhận vi phạm, tăng violation_count_today.
 * - Cấp 2: Vi phạm > 5 lần trong cùng 1 ngày -> Khóa tạm thời 24 giờ (temp_banned), tăng violation_days_count.
 * - Cấp 3: Tái phạm tạm khóa >= 3 ngày -> Tự động nâng mức phạt lên khóa vĩnh viễn (permanently_banned).
 */
@Service
@RequiredArgsConstructor
public class SecurityBanService {

    private static final Logger log = LoggerFactory.getLogger(SecurityBanService.class);

    private final IpBlacklistRepository ipBlacklistRepository;
    private final IpViolationRepository ipViolationRepository;
    private final be.web_ban_sach.repository.UserActivityLogRepository userActivityLogRepository;
    private final ConcurrentHashMap<String, Object> ipLocks = new ConcurrentHashMap<>();

    /**
     * Kiểm tra xem một IP có đang bị chặn hay không (dùng ở Middleware / Filter đầu nguồn).
     * Áp dụng đồng nhất cho mọi IP (bao gồm cả 127.0.0.1 để phục vụ kiểm thử).
     */
    @Transactional
    public boolean isIpBanned(String ipAddress) {
        if (ipAddress == null || ipAddress.isBlank()) {
            return false;
        }

        String cleanIp = ipAddress.trim();
        Optional<IpBlacklist> opt = ipBlacklistRepository.findByIpAddress(cleanIp);
        if (opt.isEmpty()) {
            return false;
        }

        IpBlacklist blacklist = opt.get();

        // 1. Nếu bị khóa vĩnh viễn -> Chặn ngay lập tức (HTTP 403)
        if (blacklist.getBanStatus() == BanStatus.permanently_banned) {
            return true;
        }

        // 2. Nếu bị khóa tạm thời
        if (blacklist.getBanStatus() == BanStatus.temp_banned) {
            if (blacklist.getBannedUntil() != null && blacklist.getBannedUntil().isAfter(LocalDateTime.now())) {
                return true;
            } else {
                // Đã hết thời hạn khóa 24h -> Tự động mở khóa
                blacklist.setBanStatus(BanStatus.none);
                blacklist.setBannedUntil(null);
                blacklist.setReason("Hết hạn khóa tạm thời");
                ipBlacklistRepository.save(blacklist);
                log.info("IP [{}] đã tự động hết hạn khóa tạm thời và được mở khóa.", cleanIp);
                return false;
            }
        }

        return false;
    }

    /**
     * Ghi nhận vi phạm tần suất request và thực hiện leo thang mức phạt tự động (Multi-tier Ban).
     * Áp dụng đầy đủ cho mọi IP để kiểm thử chính xác cơ chế phạt.
     */
    @Transactional
    public void recordViolation(String ipAddress, String endpoint, String httpMethod, Long userId, String userAgent) {
        if (ipAddress == null || ipAddress.isBlank()) return;
        String cleanIp = ipAddress.trim();
        LocalDateTime now = LocalDateTime.now();

        // 1. Lưu bản ghi lịch sử vi phạm vào ip_violations (để audit log)
        IpViolation violation = IpViolation.builder()
                .ipAddress(cleanIp)
                .violationType("RATE_LIMIT_EXCEEDED")
                .requestCount(101)
                .endpoint(endpoint)
                .httpMethod(httpMethod)
                .userId(userId)
                .userAgent(userAgent != null && userAgent.length() > 500 ? userAgent.substring(0, 500) : userAgent)
                .createdAt(now)
                .build();
        ipViolationRepository.save(violation);

        // 2. Khóa đồng bộ theo IP (Thread Lock) để tránh Race Condition khi 15-20 request F5 gửi song song
        Object lock = ipLocks.computeIfAbsent(cleanIp, k -> new Object());
        synchronized (lock) {
            IpBlacklist blacklist = ipBlacklistRepository.findByIpAddress(cleanIp)
                    .orElseGet(() -> IpBlacklist.builder()
                            .ipAddress(cleanIp)
                            .violationCountToday(0)
                            .violationDaysCount(0)
                            .banStatus(BanStatus.none)
                            .build());

            // Nếu IP đã bị khóa vĩnh viễn thì dừng, không xử lý tiếp
            if (blacklist.getBanStatus() == BanStatus.permanently_banned) {
                return;
            }

            // ĐỢT BÙNG NỔ REQUEST (BURST COOLDOWN 30 GIÂY):
            // Một chuỗi request dồn dập do người dùng F5 hoặc bot gửi trong vòng 30 giây
            // chỉ được tính là 1 LẦN VI PHẠM DUY NHẤT.
            boolean isNewIncident = (blacklist.getLastViolationAt() == null ||
                    blacklist.getLastViolationAt().isBefore(now.minusSeconds(30)));

            if (isNewIncident) {
                blacklist.setViolationCountToday(blacklist.getViolationCountToday() + 1);
                blacklist.setLastViolationAt(now);
                log.warn("CẢNH BÁO BẢO MẬT: IP [{}] vi phạm chạm ngưỡng tần suất (Lần thứ {}/5 trong ngày)",
                        cleanIp, blacklist.getViolationCountToday());
            }

            // LOGIC LEO THANG PHẠT (Multi-Tier Ban Engine):
            // Cấp 1: Trong cùng 1 ngày, nếu vi phạm quá 5 lần (violationCountToday > 5):
            if (blacklist.getViolationCountToday() > 5 && blacklist.getBanStatus() == BanStatus.none) {
                blacklist.setBanStatus(BanStatus.temp_banned);
                blacklist.setBannedUntil(now.plusDays(1)); // Tự động khóa tạm thời 24 giờ

                // Cấp 2: Tăng số ngày vi phạm tích lũy (violationDaysCount)
                // QUAN TRỌNG: Mỗi ngày lịch chỉ được tăng tối đa 1 lần, tuyệt đối không tăng nhiều lần trong cùng 1 ngày!
                LocalDate today = now.toLocalDate();
                LocalDate lastBanDate = (blacklist.getUpdatedAt() != null) ? blacklist.getUpdatedAt().toLocalDate() : null;
                if (lastBanDate == null || !lastBanDate.isEqual(today) || blacklist.getViolationDaysCount() == 0) {
                    blacklist.setViolationDaysCount(blacklist.getViolationDaysCount() + 1);
                }

                blacklist.setReason("Vượt quá 100 req/min quá 5 lần trong cùng 1 ngày (Khóa tạm thời 24 giờ)");
                log.warn("ÁP DỤNG HÌNH PHẠT: IP [{}] đã vi phạm {} lần hôm nay -> Khóa tạm thời 24h tới {} (Ngày vi phạm thứ {})",
                        cleanIp, blacklist.getViolationCountToday(), blacklist.getBannedUntil(), blacklist.getViolationDaysCount());

                // Cấp 3: Nếu tái phạm bị ban tạm thời lặp lại >= 3 ngày khác nhau -> Tự động nâng lên khóa vĩnh viễn
                if (blacklist.getViolationDaysCount() >= 3) {
                    blacklist.setBanStatus(BanStatus.permanently_banned);
                    blacklist.setBannedUntil(null);
                    blacklist.setReason("Tự động nâng mức phạt KHÓA VĨNH VIỄN do tái phạm quá 3 ngày");
                    log.error("HÌNH PHẠT TỐI CAO: IP [{}] đã tích lũy {} ngày vi phạm -> Khóa vĩnh viễn!",
                            cleanIp, blacklist.getViolationDaysCount());
                }

                // Yêu cầu 3: Tự động xóa log có hành động là "PAGE_VIEW" của các IP bị khóa tạm thời do spam quá 1 phút tránh tràn dữ liệu
                try {
                    int purgedCount = userActivityLogRepository.deletePageViewsByIpAddress(cleanIp);
                    if (purgedCount > 0) {
                        log.info("CHỐNG TRÀN BỘ NHỚ: Đã tự động dọn dẹp {} bản ghi PAGE_VIEW rác của IP [{}] do bị khóa.",
                                purgedCount, cleanIp);
                    }
                } catch (Exception ex) {
                    log.warn("Không thể xóa log PAGE_VIEW rác của IP {}: {}", cleanIp, ex.getMessage());
                }
            }

            ipBlacklistRepository.save(blacklist);
        }
    }

    /**
     * Mở khóa (Unban) IP thủ công bởi Quản trị viên.
     */
    @Transactional
    public IpBlacklist unbanIp(String ipAddress) {
        IpBlacklist blacklist = ipBlacklistRepository.findByIpAddress(ipAddress)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy IP: " + ipAddress));

        blacklist.setBanStatus(BanStatus.none);
        blacklist.setBannedUntil(null);
        blacklist.setViolationCountToday(0);
        blacklist.setViolationDaysCount(0); // Đặt lại toàn bộ số ngày vi phạm để quản trị viên kiểm thử lại từ đầu
        blacklist.setReason("Quản trị viên đã mở khóa");
        return ipBlacklistRepository.save(blacklist);
    }

    /**
     * Khóa vĩnh viễn thủ công bởi Quản trị viên.
     */
    @Transactional
    public IpBlacklist permanentBanIp(String ipAddress, String reason) {
        IpBlacklist blacklist = ipBlacklistRepository.findByIpAddress(ipAddress)
                .orElseGet(() -> IpBlacklist.builder()
                        .ipAddress(ipAddress)
                        .violationCountToday(0)
                        .violationDaysCount(0)
                        .build());

        blacklist.setBanStatus(BanStatus.permanently_banned);
        blacklist.setBannedUntil(null);
        blacklist.setReason(reason != null && !reason.isBlank() ? reason : "Quản trị viên khóa vĩnh viễn thủ công");
        blacklist.setLastViolationAt(LocalDateTime.now());
        return ipBlacklistRepository.save(blacklist);
    }

    /**
     * Thêm IP vào Blacklist tùy biến thời gian (hoặc tạm khóa/vĩnh viễn).
     */
    @Transactional
    public IpBlacklist addIpToBlacklist(String ipAddress, BanStatus status, Integer hours, String reason) {
        IpBlacklist blacklist = ipBlacklistRepository.findByIpAddress(ipAddress)
                .orElseGet(() -> IpBlacklist.builder()
                        .ipAddress(ipAddress)
                        .violationCountToday(0)
                        .violationDaysCount(0)
                        .build());

        blacklist.setBanStatus(status);
        if (status == BanStatus.temp_banned) {
            int duration = (hours != null && hours > 0) ? hours : 24;
            blacklist.setBannedUntil(LocalDateTime.now().plusHours(duration));
        } else if (status == BanStatus.permanently_banned) {
            blacklist.setBannedUntil(null);
        } else {
            blacklist.setBannedUntil(null);
        }
        blacklist.setReason(reason != null ? reason : "Thiết lập thủ công bởi quản trị viên");
        blacklist.setLastViolationAt(LocalDateTime.now());
        return ipBlacklistRepository.save(blacklist);
    }

    /**
     * Tự động đặt lại số lần vi phạm trong ngày vào lúc 00:00 mỗi đêm
     */
    @Scheduled(cron = "0 0 0 * * *")
    @Transactional
    public void resetDailyCounters() {
        log.info("Chạy tác vụ định kỳ: Đặt lại violation_count_today về 0 cho ngày mới.");
        ipBlacklistRepository.resetDailyViolationCounts();
    }

    /**
     * Tác vụ định kỳ hàng giờ: Tự động dọn dẹp các log PAGE_VIEW của mọi IP đang bị khóa để giải phóng bộ nhớ DB
     */
    @Scheduled(cron = "0 0 * * * *")
    @Transactional
    public void cleanupBannedIpPageViews() {
        try {
            int purged = userActivityLogRepository.deletePageViewsForBannedIps();
            if (purged > 0) {
                log.info("DỌN DẸP ĐỊNH KỲ: Đã tự động xóa {} log PAGE_VIEW tồn đọng của các IP bị khóa.", purged);
            }
        } catch (Exception ex) {
            log.warn("Lỗi khi dọn dẹp PAGE_VIEW định kỳ: {}", ex.getMessage());
        }
    }
}

