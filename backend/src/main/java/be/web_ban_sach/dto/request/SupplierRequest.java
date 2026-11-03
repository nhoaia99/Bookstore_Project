package be.web_ban_sach.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SupplierRequest {
    @NotBlank(message = "Mã nhà cung cấp không được để trống")
    private String code;

    @NotBlank(message = "Tên nhà cung cấp không được để trống")
    private String name;

    private String contactName;
    private String phone;
    private String email;
    private String address;
    private String taxCode;

    @Builder.Default
    private String status = "active";

    private String note;
}

