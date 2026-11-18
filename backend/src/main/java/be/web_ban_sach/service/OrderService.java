package be.web_ban_sach.service;

import be.web_ban_sach.dto.request.AdminOrderFilterRequest;
import be.web_ban_sach.dto.request.CancelOrderRequest;
import be.web_ban_sach.dto.request.CheckoutRequest;
import be.web_ban_sach.dto.request.UpdateOrderStatusRequest;
import be.web_ban_sach.dto.response.OrderDetailResponse;
import be.web_ban_sach.dto.response.OrderSummaryResponse;
import be.web_ban_sach.dto.response.PageResponse;
import be.web_ban_sach.dto.response.VnPayResponse;
import be.web_ban_sach.entity.enums.OrderStatus;
import jakarta.servlet.http.HttpServletRequest;

/**
 * Interface nghiệp vụ xử lý đặt hàng, lịch sử đơn, hủy đơn và quản trị đơn hàng.
 */
public interface OrderService {

    /**
     * Khách hàng đặt đơn hàng mới (hỗ trợ cả COD và VNPay).
     */
    OrderDetailResponse checkout(Long userId, CheckoutRequest request, HttpServletRequest httpRequest);

    /**
     * Lấy lịch sử đơn hàng của tài khoản đang đăng nhập (kèm bộ lọc trạng thái và phân trang).
     */
    PageResponse<OrderSummaryResponse> getMyOrders(Long userId, OrderStatus status, int page, int size);

    /**
     * Xem chi tiết một đơn hàng theo ID.
     */
    OrderDetailResponse getOrderDetail(Long userId, Long orderId, boolean isAdminOrStaff);

    /**
     * Xem chi tiết đơn hàng theo ID hoặc Mã đơn hàng (orderCode).
     */
    OrderDetailResponse getOrderDetailByIdOrCode(Long userId, String idOrCode, boolean isAdminOrStaff);

    /**
     * Tra cứu đơn hàng công khai theo Mã đơn hàng và SĐT nhận hàng.
     */
    OrderDetailResponse trackOrder(String orderCode, String phone);

    /**
     * Khách hàng tự hủy đơn khi đơn còn ở trạng thái 'pending' và hoàn lại số lượng tồn kho.
     */
    OrderDetailResponse cancelOrder(Long userId, Long orderId, CancelOrderRequest request, boolean isAdminOrStaff);

    /**
     * Hủy đơn hàng theo ID hoặc Mã đơn hàng.
     */
    OrderDetailResponse cancelOrderByIdOrCode(Long userId, String idOrCode, CancelOrderRequest request, boolean isAdminOrStaff);

    /**
     * Tạo lại link thanh toán VNPay cho đơn hàng chưa thanh toán.
     */
    VnPayResponse retryVnPayPayment(Long userId, Long orderId, HttpServletRequest httpRequest);

    /**
     * Quản trị viên tra cứu và lọc danh sách toàn bộ đơn hàng có phân trang.
     */
    PageResponse<OrderSummaryResponse> getAdminOrders(AdminOrderFilterRequest filterRequest);

    /**
     * Quản trị viên cập nhật trạng thái đơn hàng (confirmed -> processing -> shipping).
     */
    OrderDetailResponse updateOrderStatus(Long orderId, UpdateOrderStatusRequest request);

    /**
     * Khách hàng xác nhận "Đã nhận được hàng" khi đơn đang ở trạng thái shipping -> chuyển sang completed.
     */
    OrderDetailResponse confirmOrderReceived(Long userId, String idOrCode);

    /**
     * Khách hàng báo "Chưa nhận được hàng" khi đơn đang ở trạng thái shipping -> tạm dừng tự động hoàn tất 7 ngày.
     */
    OrderDetailResponse reportDeliveryIssue(Long userId, String idOrCode, String reason);

    /**
     * Quản trị viên / Nhân viên xử lý khiếu nại giao hàng (CONTINUE_SHIPPING | CANCEL_REFUND | CONFIRM_DELIVERED).
     */
    OrderDetailResponse resolveDeliveryIssue(Long orderId, String action, String adminNote);
}
