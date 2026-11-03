package be.web_ban_sach.service;

import be.web_ban_sach.dto.response.VnPayResponse;
import be.web_ban_sach.entity.Order;
import jakarta.servlet.http.HttpServletRequest;

import java.util.Map;

/**
 * Interface nghiệp vụ tích hợp cổng thanh toán trực tuyến (VNPay Sandbox).
 */
public interface PaymentService {

    /**
     * Tạo URL chuyển hướng sang cổng thanh toán VNPay.
     */
    VnPayResponse createVnPayPaymentUrl(Order order, HttpServletRequest request);

    /**
     * Xử lý Webhook IPN từ VNPay gửi ngầm về server Backend.
     * Kiểm tra chữ ký Checksum, cập nhật trạng thái đơn hàng và ghi log giao dịch.
     */
    Map<String, String> processVnPayIpn(Map<String, String> params);

    /**
     * Xử lý kết quả trả về khi người dùng hoàn tất thanh toán trên giao diện VNPay và quay lại web.
     */
    Order processVnPayReturn(Map<String, String> params);
}
