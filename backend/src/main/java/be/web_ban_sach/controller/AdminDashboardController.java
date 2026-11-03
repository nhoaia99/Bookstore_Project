package be.web_ban_sach.controller;

import be.web_ban_sach.dto.response.ApiResponse;
import be.web_ban_sach.dto.response.DashboardStatsResponse;
import be.web_ban_sach.service.DashboardService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Controller cung cấp dữ liệu số liệu thống kê cho Bảng điều khiển Quản trị (Admin Dashboard).
 */
@RestController
@RequestMapping({"/api/admin/dashboard", "/api/v1/admin/dashboard"})
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
public class AdminDashboardController {

    private final DashboardService dashboardService;

    /**
     * API 2. Lấy toàn bộ số liệu thống kê tổng quan:
     * - Doanh thu tháng hiện tại và % tăng trưởng so với tháng trước.
     * - Số đơn hàng mới cần xử lý (pending / confirmed).
     * - Danh sách top 5 sách bán chạy nhất và top 5 sách sắp hết hàng (stock_quantity <= 5).
     * - Thống kê doanh thu theo 7 ngày gần nhất để vẽ biểu đồ.
     * GET /api/admin/dashboard/stats
     */
    @GetMapping("/stats")
    public ResponseEntity<ApiResponse<DashboardStatsResponse>> getDashboardStats() {
        DashboardStatsResponse stats = dashboardService.getDashboardStats();
        return ResponseEntity.ok(ApiResponse.success("Lấy số liệu thống kê Dashboard thành công!", stats));
    }
}
