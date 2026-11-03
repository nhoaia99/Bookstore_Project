package be.web_ban_sach.dto.request;

import com.fasterxml.jackson.annotation.JsonAlias;
import jakarta.validation.constraints.NotBlank;
import lombok.*;

/**
 * DTO yêu cầu hủy đơn hàng từ khách hàng hoặc quản trị viên.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CancelOrderRequest {

    @JsonAlias({"cancelledReason", "cancelled_reason"})
    @NotBlank(message = "Vui lòng nhập lý do hủy đơn hàng")
    private String reason;
}
