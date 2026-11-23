package be.web_ban_sach.dto.request;

import be.web_ban_sach.entity.enums.PaymentMethod;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import lombok.*;

import java.util.ArrayList;
import java.util.List;

/**
 * DTO đặt hàng trực tuyến từ phía Khách hàng.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CheckoutRequest {

    @NotBlank(message = "Họ tên người nhận không được để trống")
    private String recipientName;

    @NotBlank(message = "Số điện thoại người nhận không được để trống")
    @Pattern(regexp = "^(0|\\+84)[0-9]{9}$", message = "Số điện thoại người nhận không hợp lệ")
    private String recipientPhone;

    @NotBlank(message = "Địa chỉ nhận hàng không được để trống")
    private String shippingAddress;

    @NotNull(message = "Phương thức thanh toán không được để trống")
    private PaymentMethod paymentMethod;

    private String customerNotes;

    private String couponCode;

    /**
     * Phương thức giao hàng: "standard" (mặc định) hoặc "express" (hỏa tốc 2 giờ, +25.000đ,
     * chỉ áp dụng nội thành Hà Nội và TP.HCM).
     */
    private String deliveryMethod;

    /**
     * Danh sách sản phẩm mua ngay (nếu mua trực tiếp không qua giỏ hàng).
     * Nếu để trống, hệ thống sẽ tự động lấy toàn bộ sản phẩm đang có trong Giỏ hàng của user.
     */
    @Builder.Default
    private List<CheckoutItemRequest> items = new ArrayList<>();
}
