package be.web_ban_sach.controller;

import be.web_ban_sach.dto.request.AdminOrderFilterRequest;
import be.web_ban_sach.dto.request.UpdateOrderStatusRequest;
import be.web_ban_sach.dto.response.ApiResponse;
import be.web_ban_sach.dto.response.OrderDetailResponse;
import be.web_ban_sach.dto.response.OrderSummaryResponse;
import be.web_ban_sach.dto.response.PageResponse;
import be.web_ban_sach.entity.enums.ActivityRole;
import be.web_ban_sach.security.CustomUserDetails;
import be.web_ban_sach.service.OrderService;
import be.web_ban_sach.service.UserTrackingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

/**
 * Controller quản trị vòng đời đơn hàng dành cho Quản trị viên và Nhân viên (Admin & Staff).
 */
@RestController
@RequestMapping({"/api/admin/orders", "/api/v1/admin/orders"})
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
public class AdminOrderController {

    private final OrderService orderService;
    private final UserTrackingService userTrackingService;

    /**
     * API 3.1. Danh sách đơn hàng toàn hệ thống có tìm kiếm theo mã, khách hàng, sđt và phân trang.
     * GET /api/admin/orders?orderCode=ORD&orderStatus=pending&page=0&size=10
     */
    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<OrderSummaryResponse>>> getAdminOrders(
            @ModelAttribute AdminOrderFilterRequest filterRequest) {
        PageResponse<OrderSummaryResponse> response = orderService.getAdminOrders(filterRequest);
        return ResponseEntity.ok(ApiResponse.success("Lấy danh sách đơn hàng quản trị thành công!", response));
    }

    /**
     * Lấy chi tiết đơn hàng cho trang Quản trị (hỗ trợ cả ID số và orderCode).
     * GET /api/admin/orders/{id}
     */
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<OrderDetailResponse>> getAdminOrderDetail(@PathVariable String id) {
        OrderDetailResponse response = orderService.getOrderDetailByIdOrCode(null, id, true);
        return ResponseEntity.ok(ApiResponse.success("Lấy chi tiết đơn hàng thành công!", response));
    }

    public record ResolveDeliveryIssueRequest(String action, String adminNote) {}

    /**
     * API 3.2. Chuyển trạng thái đơn hàng (confirmed -> processing -> shipping).
     * PATCH /api/admin/orders/{id}/status
     */
    @PatchMapping("/{id}/status")
    public ResponseEntity<ApiResponse<OrderDetailResponse>> updateOrderStatus(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable Long id,
            @Valid @RequestBody UpdateOrderStatusRequest request) {
        OrderDetailResponse response = orderService.updateOrderStatus(id, request);
        ActivityRole role = (currentUser != null && currentUser.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN")))
                ? ActivityRole.admin : ActivityRole.staff;
        Long userId = currentUser != null ? currentUser.getId() : null;
        userTrackingService.logActivityAsync(
                userId, null, "127.0.0.1", "Admin Panel", role,
                "UPDATE_ORDER_STATUS", id,
                java.util.Map.of("orderCode", response.getOrderCode() != null ? response.getOrderCode() : "",
                                 "orderStatus", request.getOrderStatus() != null ? request.getOrderStatus() : "",
                                 "recipientName", response.getRecipientName() != null ? response.getRecipientName() : "")
        );
        return ResponseEntity.ok(ApiResponse.success("Cập nhật trạng thái đơn hàng thành công!", response));
    }

    /**
     * API 3.3. Admin / Nhân viên xử lý khiếu nại "Chưa nhận được hàng" của khách:
     * - CONTINUE_SHIPPING: Gia hạn giao hàng & reset bộ đếm 7 ngày
     * - CANCEL_REFUND: Giao thất bại / thất lạc -> Hủy đơn, hoàn kho & hoàn tiền
     * - CONFIRM_DELIVERED: Đã đối soát khách đã nhận được hàng -> chuyển sang completed
     * POST /api/admin/orders/{id}/resolve-issue
     */
    @PostMapping("/{id}/resolve-issue")
    public ResponseEntity<ApiResponse<OrderDetailResponse>> resolveDeliveryIssue(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable Long id,
            @RequestBody ResolveDeliveryIssueRequest request) {
        String action = request != null ? request.action() : "CONTINUE_SHIPPING";
        String adminNote = request != null ? request.adminNote() : null;
        OrderDetailResponse response = orderService.resolveDeliveryIssue(id, action, adminNote);
        ActivityRole role = (currentUser != null && currentUser.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN")))
                ? ActivityRole.admin : ActivityRole.staff;
        Long userId = currentUser != null ? currentUser.getId() : null;
        userTrackingService.logActivityAsync(
                userId, null, "127.0.0.1", "Admin Panel", role,
                "RESOLVE_DELIVERY_ISSUE", id,
                java.util.Map.of("orderCode", response.getOrderCode() != null ? response.getOrderCode() : "",
                                 "action", action,
                                 "adminNote", adminNote != null ? adminNote : "")
        );
        return ResponseEntity.ok(ApiResponse.success("Đã xử lý khiếu nại giao hàng thành công!", response));
    }
}
