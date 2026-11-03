package be.web_ban_sach.dto.request;

import be.web_ban_sach.entity.enums.OrderStatus;
import jakarta.validation.constraints.NotNull;
import lombok.*;

/**
 * DTO cập nhật trạng thái đơn hàng (Dành cho Quản trị viên/Nhân viên).
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UpdateOrderStatusRequest {

    @NotNull(message = "Trạng thái đơn hàng mới không được để trống")
    private OrderStatus orderStatus;

    private String note;
}
