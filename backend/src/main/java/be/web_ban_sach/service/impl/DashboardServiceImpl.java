package be.web_ban_sach.service.impl;

import be.web_ban_sach.dto.response.DailyRevenueResponse;
import be.web_ban_sach.dto.response.DashboardStatsResponse;
import be.web_ban_sach.dto.response.LowStockBookResponse;
import be.web_ban_sach.dto.response.TopSellingBookResponse;
import be.web_ban_sach.entity.Book;
import be.web_ban_sach.entity.BookImage;
import be.web_ban_sach.entity.enums.BookStatus;
import be.web_ban_sach.repository.BookRepository;
import be.web_ban_sach.repository.OrderRepository;
import be.web_ban_sach.repository.UserRepository;
import be.web_ban_sach.service.DashboardService;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

/**
 * Cài đặt nghiệp vụ tổng hợp thống kê báo cáo Dashboard cho Quản trị viên.
 */
@Service
@RequiredArgsConstructor
public class DashboardServiceImpl implements DashboardService {

    private static final Logger log = LoggerFactory.getLogger(DashboardServiceImpl.class);

    private final OrderRepository orderRepository;
    private final BookRepository bookRepository;
    private final UserRepository userRepository;

    @Override
    @Transactional(readOnly = true)
    public DashboardStatsResponse getDashboardStats() {
        LocalDateTime now = LocalDateTime.now();
        LocalDate today = LocalDate.now();

        // 1. DOANH THU THÁNG HIỆN TẠI VÀ % TĂNG TRƯỞNG SO VỚI THÁNG TRƯỚC
        LocalDateTime startCurrentMonth = today.withDayOfMonth(1).atStartOfDay();
        BigDecimal currentMonthRevenue = orderRepository.sumRevenueBetweenDates(startCurrentMonth, now);
        if (currentMonthRevenue == null) currentMonthRevenue = BigDecimal.ZERO;

        LocalDate firstDayPrevMonth = today.minusMonths(1).withDayOfMonth(1);
        LocalDateTime startPrevMonth = firstDayPrevMonth.atStartOfDay();
        LocalDateTime endPrevMonth = startCurrentMonth.minusNanos(1);
        BigDecimal previousMonthRevenue = orderRepository.sumRevenueBetweenDates(startPrevMonth, endPrevMonth);
        if (previousMonthRevenue == null) previousMonthRevenue = BigDecimal.ZERO;

        Double growthRate = 0.0;
        if (previousMonthRevenue.compareTo(BigDecimal.ZERO) > 0) {
            BigDecimal diff = currentMonthRevenue.subtract(previousMonthRevenue);
            growthRate = diff.multiply(BigDecimal.valueOf(100))
                    .divide(previousMonthRevenue, 1, RoundingMode.HALF_UP)
                    .doubleValue();
        } else if (currentMonthRevenue.compareTo(BigDecimal.ZERO) > 0) {
            growthRate = 100.0;
        }

        // 2. SỐ ĐƠN HÀNG MỚI CẦN XỬ LÝ (PENDING HOẶC CONFIRMED)
        Long pendingOrderCount = orderRepository.countPendingOrders();
        if (pendingOrderCount == null) pendingOrderCount = 0L;

        // 3. TOP 5 SÁCH BÁN CHẠY NHẤT (sold_count DESC)
        List<Book> topBooks = bookRepository.findTop5ByStatusOrderBySoldCountDesc(BookStatus.published);
        List<TopSellingBookResponse> topSellingResponses = topBooks.stream().map(b -> TopSellingBookResponse.builder()
                .id(b.getId())
                .title(b.getTitle())
                .slug(b.getSlug())
                .sku(b.getSku())
                .authorName(b.getBookAuthors() != null && !b.getBookAuthors().isEmpty() && b.getBookAuthors().get(0).getAuthor() != null
                        ? b.getBookAuthors().get(0).getAuthor().getName() : "Nhiều tác giả")
                .categoryName(b.getCategories() != null && !b.getCategories().isEmpty()
                        ? b.getCategories().get(0).getName() : "Sách")
                .thumbnailUrl(extractThumbnailUrl(b))
                .originalPrice(b.getOriginalPrice())
                .salePrice(b.getSalePrice())
                .soldCount(b.getSoldCount())
                .stockQuantity(b.getStockQuantity())
                .build()
        ).toList();

        // 4. TOP 5 SÁCH SẮP HẾT HÀNG (stock_quantity <= 5)
        List<Book> lowStockList = bookRepository.findTop5ByStockQuantityLessThanEqualAndStatusOrderByStockQuantityAsc(5, BookStatus.published);
        List<LowStockBookResponse> lowStockResponses = lowStockList.stream().map(b -> LowStockBookResponse.builder()
                .id(b.getId())
                .title(b.getTitle())
                .slug(b.getSlug())
                .sku(b.getSku())
                .thumbnailUrl(extractThumbnailUrl(b))
                .stockQuantity(b.getStockQuantity())
                .salePrice(b.getSalePrice())
                .categoryName(b.getCategories() != null && !b.getCategories().isEmpty()
                        ? b.getCategories().get(0).getName() : "Sách")
                .build()
        ).toList();

        // 5. THỐNG KÊ DOANH THU THEO 7 NGÀY GẦN NHẤT ĐỂ VẼ BIỂU ĐỒ
        LocalDate startDate7Days = today.minusDays(6);
        List<Object[]> rawDailyStats = orderRepository.getDailyRevenueSinceDate(startDate7Days.atStartOfDay());

        Map<String, DailyRevenueResponse> dateMap = new HashMap<>();
        for (Object[] row : rawDailyStats) {
            if (row[0] != null) {
                String dateStr = row[0].toString();
                BigDecimal rev = row[1] != null ? (BigDecimal) row[1] : BigDecimal.ZERO;
                Long count = row[2] != null ? ((Number) row[2]).longValue() : 0L;
                dateMap.put(dateStr, new DailyRevenueResponse(dateStr, rev, count));
            }
        }

        DateTimeFormatter dtf = DateTimeFormatter.ofPattern("yyyy-MM-dd");
        List<DailyRevenueResponse> dailyStats = new ArrayList<>();
        for (int i = 0; i < 7; i++) {
            LocalDate d = startDate7Days.plusDays(i);
            String dateKey = d.format(dtf);
            if (dateMap.containsKey(dateKey)) {
                dailyStats.add(dateMap.get(dateKey));
            } else {
                dailyStats.add(new DailyRevenueResponse(dateKey, BigDecimal.ZERO, 0L));
            }
        }

        // 6. CÁC CHỈ SỐ TỔNG QUAN
        long totalOrders = orderRepository.count();
        long totalBooks = bookRepository.count();
        long totalUsers = userRepository.count();

        log.info("Tính toán số liệu Dashboard thành công: Doanh thu tháng này: {} VNĐ (Tăng trưởng: {}%)", currentMonthRevenue, growthRate);

        return DashboardStatsResponse.builder()
                .currentMonthRevenue(currentMonthRevenue)
                .previousMonthRevenue(previousMonthRevenue)
                .revenueGrowthRate(growthRate)
                .pendingOrderCount(pendingOrderCount)
                .totalOrders(totalOrders)
                .totalBooks(totalBooks)
                .totalUsers(totalUsers)
                .topSellingBooks(topSellingResponses)
                .lowStockBooks(lowStockResponses)
                .dailyRevenueLast7Days(dailyStats)
                .build();
    }

    private String extractThumbnailUrl(Book book) {
        if (book.getImages() != null && !book.getImages().isEmpty()) {
            return book.getImages().stream()
                    .filter(img -> Boolean.TRUE.equals(img.getIsPrimary()))
                    .findFirst()
                    .map(BookImage::getImageUrl)
                    .orElseGet(() -> book.getImages().get(0).getImageUrl());
        }
        return null;
    }
}
