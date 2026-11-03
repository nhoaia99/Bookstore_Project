package be.web_ban_sach.service;

import be.web_ban_sach.dto.request.ChangePasswordRequest;
import be.web_ban_sach.dto.request.LoginRequest;
import be.web_ban_sach.dto.request.RefreshTokenRequest;
import be.web_ban_sach.dto.request.RegisterRequest;
import be.web_ban_sach.dto.response.AuthResponse;
import be.web_ban_sach.dto.response.UserResponse;

/**
 * Interface nghiệp vụ xác thực tài khoản và phân quyền người dùng.
 */
public interface AuthService {

    /**
     * Đăng ký tài khoản khách hàng mới.
     */
    AuthResponse register(RegisterRequest request);

    /**
     * Đăng nhập hệ thống bằng email và mật khẩu.
     */
    AuthResponse login(LoginRequest request);

    /**
     * Cấp mới Access Token từ Refresh Token.
     */
    AuthResponse refreshToken(RefreshTokenRequest request);

    /**
     * Lấy thông tin hồ sơ của tài khoản đang đăng nhập.
     */
    UserResponse getCurrentUserProfile(Long userId);

    /**
     * Cập nhật thông tin hồ sơ người dùng.
     */
    UserResponse updateProfile(Long userId, java.util.Map<String, String> body);

    /**
     * Đổi mật khẩu tài khoản.
     */
    void changePassword(Long userId, ChangePasswordRequest request);

    /**
     * Đăng xuất hệ thống và thu hồi refresh token.
     */
    void logout(Long userId);
}
