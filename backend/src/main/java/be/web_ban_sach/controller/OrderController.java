package be.web_ban_sach.controller;

import be.web_ban_sach.dto.request.CancelOrderRequest;
import be.web_ban_sach.dto.request.CheckoutRequest;
import be.web_ban_sach.dto.response.*;
import be.web_ban_sach.entity.enums.ActivityRole;
import be.web_ban_sach.entity.enums.OrderStatus;
import be.web_ban_sach.security.CustomUserDetails;
import be.web_ban_sach.service.OrderService;
import be.web_ban_sach.service.UserTrackingService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * Controller xử lý đặt hàng, lịch sử đơn hàng và thao tác hủy đơn từ phía Khách hàng.
 */
@RestController
@RequestMapping({"/api/orders", "/api/v1/orders"})
@RequiredArgsConstructor
@PreAuthorize("isAuthenticated()")
public class OrderController {

    private final OrderService orderService;
    private final UserTrackingService userTrackingService;

    /**
     * API Đặt hàng trực tuyến (Hỗ trợ COD và tạo URL thanh toán VNPay nếu chọn vnpay).
     * POST /api/orders/checkout
     */
    @PostMapping("/checkout")
    public ResponseEntity<ApiResponse<OrderDetailResponse>> checkout(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @Valid @RequestBody CheckoutRequest request,
            HttpServletRequest httpRequest) {
        Long userId = userDetails != null ? userDetails.getId() : null;
        OrderDetailResponse response = orderService.checkout(userId, request, httpRequest);

        // Ghi nhận hành vi PURCHASE_SUCCESS cho từng cuốn sách (+10 điểm Recommendation Engine)
        if (response.getItems() != null) {
            for (OrderItemResponse item : response.getItems()) {
                userTrackingService.logActivityAsync(
                        userId, null, httpRequest.getRemoteAddr(), httpRequest.getHeader("User-Agent"),
                        ActivityRole.customer, "PURCHASE_SUCCESS", item.getBookId(),
                        Map.of("orderCode", response.getOrderCode() != null ? response.getOrderCode() : "",
                               "bookTitle", item.getBookTitle() != null ? item.getBookTitle() : "",
                               "quantity", item.getQuantity() != null ? item.getQuantity() : 1)
                );
            }
        }

        // Ghi nhận nhật ký tạo đơn hàng tổng thể ORDER_CREATED
        userTrackingService.logActivityAsync(
                userId, null, httpRequest.getRemoteAddr(), httpRequest.getHeader("User-Agent"),
                ActivityRole.customer, "ORDER_CREATED", response.getId(),
                Map.of("orderCode", response.getOrderCode() != null ? response.getOrderCode() : "",
                       "totalAmount", response.getTotalAmount() != null ? response.getTotalAmount() : 0,
                       "paymentMethod", response.getPaymentMethod() != null ? response.getPaymentMethod().name() : "")
        );

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.success("Đặt hàng thành công!", response));
    }

    /**
     * API 2.1. Lấy lịch sử đơn hàng của khách hàng (có lọc theo trạng thái và phân trang).
     * GET /api/orders/my-orders?status=pending&page=0&size=10
     */
    @GetMapping("/my-orders")
    public ResponseEntity<ApiResponse<PageResponse<OrderSummaryResponse>>> getMyOrders(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestParam(required = false) OrderStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        PageResponse<OrderSummaryResponse> response = orderService.getMyOrders(userDetails.getId(), status, page, size);
        return ResponseEntity.ok(ApiResponse.success("Lấy lịch sử đơn hàng thành công!", response));
    }

    /**
     * Xem thông tin chi tiết một đơn hàng của khách hàng (theo ID hoặc orderCode).
     * GET /api/orders/{id}
     */
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<OrderDetailResponse>> getOrderDetail(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @PathVariable String id) {
        OrderDetailResponse response = orderService.getOrderDetailByIdOrCode(userDetails.getId(), id, false);
        return ResponseEntity.ok(ApiResponse.success("Lấy chi tiết đơn hàng thành công!", response));
    }

    /**
     * API 2.2. Khách hàng tự hủy đơn hàng khi đơn còn ở trạng thái 'pending'.
     * Lưu lý do vào cancelled_reason và hoàn lại số lượng tồn kho (stock_quantity).
     * PUT /api/orders/{id}/cancel
     */
    @PutMapping("/{id}/cancel")
    public ResponseEntity<ApiResponse<OrderDetailResponse>> cancelOrder(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @PathVariable String id,
            @RequestBody(required = false) CancelOrderRequest request,
            HttpServletRequest httpRequest) {
        OrderDetailResponse response = orderService.cancelOrderByIdOrCode(userDetails.getId(), id, request, false);
        userTrackingService.logActivityAsync(
                userDetails != null ? userDetails.getId() : null, null,
                httpRequest != null ? httpRequest.getRemoteAddr() : null,
                httpRequest != null ? httpRequest.getHeader("User-Agent") : null,
                ActivityRole.customer, "CUSTOMER_CANCEL_ORDER", response.getId(),
                Map.of("orderCode", response.getOrderCode() != null ? response.getOrderCode() : "",
                       "cancelledReason", request != null && request.getReason() != null ? request.getReason() : "")
        );
        return ResponseEntity.ok(ApiResponse.success("Hủy đơn hàng thành công!", response));
    }

    public record ReportDeliveryIssueRequest(String reason) {}

    /**
     * Khách hàng xác nhận "Đã nhận được hàng" khi đơn đang ở trạng thái 'shipping' -> chuyển sang 'completed'.
     * PUT /api/orders/{id}/confirm-received
     */
    @PutMapping("/{id}/confirm-received")
    public ResponseEntity<ApiResponse<OrderDetailResponse>> confirmOrderReceived(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @PathVariable String id,
            HttpServletRequest httpRequest) {
        OrderDetailResponse response = orderService.confirmOrderReceived(userDetails.getId(), id);
        userTrackingService.logActivityAsync(
                userDetails != null ? userDetails.getId() : null, null,
                httpRequest != null ? httpRequest.getRemoteAddr() : null,
                httpRequest != null ? httpRequest.getHeader("User-Agent") : null,
                ActivityRole.customer, "CUSTOMER_CONFIRM_RECEIVED", response.getId(),
                Map.of("orderCode", response.getOrderCode() != null ? response.getOrderCode() : "")
        );
        return ResponseEntity.ok(ApiResponse.success("Cảm ơn bạn đã xác nhận! Đơn hàng đã chuyển sang trạng thái Hoàn thành.", response));
    }

    /**
     * Khách hàng báo "Chưa nhận được hàng" khi đơn đang ở trạng thái 'shipping' -> tạm dừng bộ đếm tự hoàn tất 7 ngày.
     * PUT /api/orders/{id}/report-issue
     */
    @PutMapping("/{id}/report-issue")
    public ResponseEntity<ApiResponse<OrderDetailResponse>> reportDeliveryIssue(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @PathVariable String id,
            @RequestBody(required = false) ReportDeliveryIssueRequest request,
            HttpServletRequest httpRequest) {
        String reason = request != null ? request.reason() : null;
        OrderDetailResponse response = orderService.reportDeliveryIssue(userDetails.getId(), id, reason);
        userTrackingService.logActivityAsync(
                userDetails != null ? userDetails.getId() : null, null,
                httpRequest != null ? httpRequest.getRemoteAddr() : null,
                httpRequest != null ? httpRequest.getHeader("User-Agent") : null,
                ActivityRole.customer, "CUSTOMER_REPORT_DELIVERY_ISSUE", response.getId(),
                Map.of("orderCode", response.getOrderCode() != null ? response.getOrderCode() : "",
                       "reason", response.getDeliveryIssueReason() != null ? response.getDeliveryIssueReason() : "")
        );
        return ResponseEntity.ok(ApiResponse.success("Đã gửi phản hồi chưa nhận được hàng. Bộ phận CSKH sẽ kiểm tra với đơn vị vận chuyển ngay!", response));
    }

    /**
     * Tạo lại link thanh toán VNPay cho đơn hàng chưa thanh toán.
     * POST /api/orders/{id}/vnpay-retry
     */
    @PostMapping("/{id}/vnpay-retry")
    public ResponseEntity<ApiResponse<VnPayResponse>> retryVnPayPayment(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @PathVariable Long id,
            HttpServletRequest httpRequest) {
        VnPayResponse response = orderService.retryVnPayPayment(userDetails.getId(), id, httpRequest);
        userTrackingService.logActivityAsync(
                userDetails != null ? userDetails.getId() : null, null,
                httpRequest != null ? httpRequest.getRemoteAddr() : null,
                httpRequest != null ? httpRequest.getHeader("User-Agent") : null,
                ActivityRole.customer, "RETRY_PAYMENT", id,
                Map.of("orderId", id)
        );
        return ResponseEntity.ok(ApiResponse.success("Khởi tạo lại liên kết thanh toán VNPay thành công!", response));
    }
}
