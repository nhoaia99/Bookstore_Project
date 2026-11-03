package be.web_ban_sach.controller;

import be.web_ban_sach.dto.response.ApiResponse;
import be.web_ban_sach.dto.response.OrderDetailResponse;
import be.web_ban_sach.entity.Order;
import be.web_ban_sach.entity.enums.ActivityRole;
import be.web_ban_sach.service.PaymentService;
import be.web_ban_sach.service.UserTrackingService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * Controller tiếp nhận kết quả thanh toán từ các cổng thanh toán trực tuyến (VNPay IPN & Webhook).
 */
@RestController
@RequestMapping({"/api/payment", "/api/v1/payment"})
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentService paymentService;
    private final UserTrackingService userTrackingService;

    /**
     * API 1.2. IPN Webhook Callback từ Server VNPay gửi ngầm về Backend.
     * Kiểm tra chữ ký Checksum, cập nhật trạng thái đơn thành 'paid' và ghi log vào payment_transactions.
     * GET /api/payment/vnpay-ipn
     */
    @GetMapping("/vnpay-ipn")
    public ResponseEntity<Map<String, String>> handleVnPayIpn(@RequestParam Map<String, String> allParams) {
        Map<String, String> ipnResult = paymentService.processVnPayIpn(allParams);
        return ResponseEntity.ok(ipnResult);
    }

    /**
     * API Return URL khi người dùng thực hiện xong thanh toán trên cổng VNPay và được điều hướng về lại website.
     * GET /api/payment/vnpay-return
     */
    @GetMapping("/vnpay-return")
    public ResponseEntity<ApiResponse<OrderDetailResponse>> handleVnPayReturn(@RequestParam Map<String, String> allParams) {
        Order order = paymentService.processVnPayReturn(allParams);
        if (order != null) {
            Long userId = order.getUser() != null ? order.getUser().getId() : null;
            userTrackingService.logActivityAsync(
                    userId, null, null, null, ActivityRole.customer,
                    "PAYMENT_SUCCESS", order.getId(),
                    Map.of("orderCode", order.getOrderCode() != null ? order.getOrderCode() : "",
                           "totalAmount", order.getTotalAmount() != null ? order.getTotalAmount() : 0,
                           "paymentStatus", order.getPaymentStatus() != null ? order.getPaymentStatus().name() : "")
            );
        }
        return ResponseEntity.ok(ApiResponse.success("Xử lý kết quả thanh toán VNPay thành công!", OrderDetailResponse.fromEntity(order)));
    }
}
