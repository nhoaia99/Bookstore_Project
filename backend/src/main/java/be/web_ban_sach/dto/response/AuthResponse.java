package be.web_ban_sach.dto.response;

import lombok.*;

/**
 * DTO trả về kết quả sau khi đăng ký hoặc đăng nhập thành công.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AuthResponse {

    private String accessToken;

    private String refreshToken;

    @Builder.Default
    private String tokenType = "Bearer";

    private Long expiresIn;

    private UserResponse user;
}
