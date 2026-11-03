package be.web_ban_sach.dto.request;

import be.web_ban_sach.entity.enums.BanStatus;
import jakarta.validation.constraints.NotBlank;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BanIpRequest {

    @NotBlank(message = "Địa chỉ IP không được để trống")
    private String ipAddress;

    @Builder.Default
    private BanStatus banStatus = BanStatus.temp_banned;

    private Integer durationHours; // null hoặc số giờ (nếu là temp_banned)

    private String reason;
}

