package be.web_ban_sach.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserAddressRequest {

    @NotBlank(message = "Tên người nhận không được để trống")
    private String recipientName;

    @NotBlank(message = "Số điện thoại nhận hàng không được để trống")
    private String recipientPhone;

    @NotBlank(message = "Tỉnh/Thành phố không được để trống")
    private String province;

    /** Không bắt buộc: địa giới mới (từ 01/07/2025) bỏ cấp Quận/Huyện, chỉ còn Tỉnh → Phường/Xã */
    private String district;

    @NotBlank(message = "Phường/Xã không được để trống")
    private String ward;

    @NotBlank(message = "Địa chỉ chi tiết không được để trống")
    private String streetAddress;

    private Boolean isDefault;
}
