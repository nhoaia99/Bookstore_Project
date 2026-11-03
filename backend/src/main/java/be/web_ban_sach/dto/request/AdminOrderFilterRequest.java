package be.web_ban_sach.dto.request;

import be.web_ban_sach.entity.enums.OrderStatus;
import be.web_ban_sach.entity.enums.PaymentMethod;
import be.web_ban_sach.entity.enums.PaymentStatus;
import lombok.*;

/**
 * DTO chứa các tiêu chí tìm kiếm và lọc danh sách đơn hàng trong Admin.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AdminOrderFilterRequest {

    private String orderCode;

    private String customerName;

    private String customerPhone;

    private OrderStatus orderStatus;

    private PaymentStatus paymentStatus;

    private PaymentMethod paymentMethod;

    @Builder.Default
    private Integer page = 0;

    @Builder.Default
    private Integer size = 10;
}
