package be.web_ban_sach.service;

import lombok.Getter;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Service kiểm soát tần suất truy cập (Rate Limiting) theo Khung phút đồng hồ cố định (Fixed Clock-Minute Window).
 *
 * QUY TẮC HOẠT ĐỘNG:
 * - Khung thời gian được tính theo phút tròn của đồng hồ hệ thống (ví dụ: từ 22:40:00 -> 22:40:59).
 * - Trong phút đó, nếu gửi quá 100 requests thì bị chặn (HTTP 429 kèm Retry-After là số giây còn lại của phút đó).
 * - Đúng sang giây 00 của phút tiếp theo (ví dụ: 22:41:00), bộ đếm tự động reset về 0 và mở khóa ngay lập tức.
 * - Trong cùng 1 phút bị chặn, dù có spam thêm bao nhiêu request cũng chỉ tính là 1 LẦN VI PHẠM (strike)
 *   cho động cơ SecurityBanService, tránh tình trạng bị ban oan do F5 hàng loạt trong 1 phút.
 */
@Service
public class RateLimiterService {

    public static final int MAX_REQUESTS_PER_MINUTE = 100;

    @Getter
    public static class RateLimitResult {
        private final boolean allowed;
        private final int currentCount;
        private final long retryAfterSeconds;
        private final boolean firstViolationInWindow;

        public RateLimitResult(boolean allowed, int currentCount, long retryAfterSeconds, boolean firstViolationInWindow) {
            this.allowed = allowed;
            this.currentCount = currentCount;
            this.retryAfterSeconds = retryAfterSeconds;
            this.firstViolationInWindow = firstViolationInWindow;
        }

        public static RateLimitResult allow(int currentCount) {
            return new RateLimitResult(true, currentCount, 0, false);
        }

        public static RateLimitResult block(int currentCount, long retryAfterSeconds, boolean firstViolationInWindow) {
            return new RateLimitResult(false, currentCount, Math.max(1, retryAfterSeconds), firstViolationInWindow);
        }
    }

    private static class MinuteWindow {
        private long minuteEpoch = 0;              // Phút đồng hồ hệ thống (now / 60000)
        private int count = 0;                    // Số request tích lũy trong phút này
        private boolean violationReported = false; // Đã báo cáo vi phạm lên Ban Engine trong phút này chưa
        private long userBlockedUntilEpoch = 0;   // Dành riêng cho User: tạm khóa 60 giây khi vượt ngưỡng
    }

    // Bộ nhớ in-memory lưu trữ cửa sổ theo IP và User ID
    private final Map<String, MinuteWindow> ipWindows = new ConcurrentHashMap<>();
    private final Map<Long, MinuteWindow> userWindows = new ConcurrentHashMap<>();

    /**
     * Kiểm tra Rate Limit cho IP theo phút đồng hồ (Tối đa 100 req/min).
     * Từ phút 40 đến 41 đếm từ 1 -> 100, sang phút 41 tự động mở lại ngay.
     */
    public RateLimitResult checkIpRateLimit(String ipAddress) {
        if (ipAddress == null || ipAddress.isBlank()) {
            return RateLimitResult.allow(0);
        }

        long now = Instant.now().toEpochMilli();
        long currentMinuteEpoch = now / 60000; // Mỗi epoch đại diện cho 1 phút tròn (00s -> 59s)
        long secondsIntoMinute = (now / 1000) % 60;
        long secondsRemaining = 60 - secondsIntoMinute;

        MinuteWindow window = ipWindows.computeIfAbsent(ipAddress, k -> new MinuteWindow());
        synchronized (window) {
            // Khi đồng hồ bước sang phút mới (ví dụ từ phút 40 sang phút 41)
            if (window.minuteEpoch != currentMinuteEpoch) {
                window.minuteEpoch = currentMinuteEpoch;
                window.count = 0;
                window.violationReported = false;
            }

            // Nếu trong phút này đã đạt hoặc vượt ngưỡng tối đa 100 requests
            if (window.count >= MAX_REQUESTS_PER_MINUTE) {
                boolean isFirstViolation = !window.violationReported;
                if (isFirstViolation) {
                    window.violationReported = true;
                }
                // Trả về số giây còn lại cho đến phút tiếp theo
                return RateLimitResult.block(window.count, secondsRemaining, isFirstViolation);
            }

            // Chưa vượt ngưỡng -> Tăng biến đếm và cho phép request đi qua
            window.count++;
            return RateLimitResult.allow(window.count);
        }
    }

    /**
     * Kiểm tra Rate Limit cho User ID theo phút đồng hồ (Tối đa 100 req/min).
     * Khi vượt ngưỡng, tạm khóa gửi request từ User đó trong 60 giây.
     */
    public RateLimitResult checkUserRateLimit(Long userId) {
        if (userId == null) {
            return RateLimitResult.allow(0);
        }

        long now = Instant.now().toEpochMilli();
        long currentMinuteEpoch = now / 60000;
        long secondsIntoMinute = (now / 1000) % 60;
        long secondsRemaining = 60 - secondsIntoMinute;

        MinuteWindow window = userWindows.computeIfAbsent(userId, k -> new MinuteWindow());
        synchronized (window) {
            // Kiểm tra xem User có đang trong thời gian bị tạm khóa 60 giây không
            if (window.userBlockedUntilEpoch > now) {
                long remainingSec = Math.max(1, (window.userBlockedUntilEpoch - now) / 1000);
                return RateLimitResult.block(window.count, remainingSec, false);
            }

            // Khi đồng hồ bước sang phút mới
            if (window.minuteEpoch != currentMinuteEpoch) {
                window.minuteEpoch = currentMinuteEpoch;
                window.count = 0;
                window.violationReported = false;
            }

            // Nếu trong phút này vượt quá 100 requests
            if (window.count >= MAX_REQUESTS_PER_MINUTE) {
                window.userBlockedUntilEpoch = now + 60000; // Tạm khóa 60 giây
                boolean isFirstViolation = !window.violationReported;
                if (isFirstViolation) {
                    window.violationReported = true;
                }
                return RateLimitResult.block(window.count, 60, isFirstViolation);
            }

            window.count++;
            return RateLimitResult.allow(window.count);
        }
    }

    /**
     * Dọn dẹp định kỳ các bản ghi đã cũ (> 2 phút không gửi request) để giải phóng RAM
     */
    @Scheduled(fixedRate = 120000)
    public void cleanupStaleWindows() {
        long currentMinuteEpoch = Instant.now().toEpochMilli() / 60000;
        long now = Instant.now().toEpochMilli();

        ipWindows.entrySet().removeIf(entry -> {
            MinuteWindow w = entry.getValue();
            synchronized (w) {
                return w.minuteEpoch < (currentMinuteEpoch - 2);
            }
        });

        userWindows.entrySet().removeIf(entry -> {
            MinuteWindow w = entry.getValue();
            synchronized (w) {
                return w.minuteEpoch < (currentMinuteEpoch - 2) && w.userBlockedUntilEpoch < now;
            }
        });
    }
}
