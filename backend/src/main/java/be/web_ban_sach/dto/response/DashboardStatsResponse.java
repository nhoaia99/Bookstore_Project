package be.web_ban_sach.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.*;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

/**
 * DTO dữ liệu tổng hợp cho trang Thống kê Bảng điều khiển Quản trị (Admin Dashboard).
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DashboardStatsResponse {

    @JsonProperty("current_month_revenue")
    private BigDecimal currentMonthRevenue;

    @JsonProperty("previous_month_revenue")
    private BigDecimal previousMonthRevenue;

    @JsonProperty("revenue_growth_rate")
    private Double revenueGrowthRate; // % tăng trưởng so với tháng trước (+15.5%)

    @JsonProperty("pending_order_count")
    private Long pendingOrderCount;

    @JsonProperty("total_orders")
    private Long totalOrders;

    @JsonProperty("total_books")
    private Long totalBooks;

    @JsonProperty("total_users")
    private Long totalUsers;

    @Builder.Default
    @JsonProperty("top_selling_books")
    private List<TopSellingBookResponse> topSellingBooks = new ArrayList<>();

    @Builder.Default
    @JsonProperty("low_stock_books")
    private List<LowStockBookResponse> lowStockBooks = new ArrayList<>();

    @Builder.Default
    @JsonProperty("daily_revenue_last_7_days")
    private List<DailyRevenueResponse> dailyRevenueLast7Days = new ArrayList<>();
}
