package be.web_ban_sach.controller;

import be.web_ban_sach.dto.request.ChangePasswordRequest;
import be.web_ban_sach.dto.request.LoginRequest;
import be.web_ban_sach.dto.request.RefreshTokenRequest;
import be.web_ban_sach.dto.request.RegisterRequest;
import be.web_ban_sach.dto.response.ApiResponse;
import be.web_ban_sach.dto.response.AuthResponse;
import be.web_ban_sach.dto.response.UserResponse;
import be.web_ban_sach.entity.enums.ActivityRole;
import be.web_ban_sach.security.CustomUserDetails;
import be.web_ban_sach.service.AuthService;
import be.web_ban_sach.service.UserTrackingService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * Controller xử lý các yêu cầu xác thực tài khoản (Đăng ký, Đăng nhập, Cấp lại Token, Đổi mật khẩu).
 * Hỗ trợ cả 2 tiền tố URL: /api/v1/auth và /api/auth để đồng bộ frontend client và admin.
 */
@RestController
@RequestMapping({"/api/v1/auth", "/api/auth"})
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final UserTrackingService userTrackingService;

    /**
     * API Đăng ký tài khoản khách hàng mới.
     * Route công khai (Public).
     */
    @PostMapping("/register")
    public ResponseEntity<ApiResponse<AuthResponse>> register(
            @Valid @RequestBody RegisterRequest request,
            HttpServletRequest httpRequest) {
        AuthResponse response = authService.register(request);
        Long newUserId = (response.getUser() != null) ? response.getUser().getId() : null;
        userTrackingService.logActivityAsync(
                newUserId, null, httpRequest.getRemoteAddr(), httpRequest.getHeader("User-Agent"),
                ActivityRole.customer, "REGISTER", newUserId,
                Map.of("email", request.getEmail() != null ? request.getEmail() : "",
                       "fullName", request.getFullName() != null ? request.getFullName() : "")
        );
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.success("Đăng ký tài khoản thành công!", response));
    }

    /**
     * API Đăng nhập hệ thống (Email + Password).
     * Route công khai (Public).
     */
    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AuthResponse>> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest httpRequest) {
        AuthResponse response = authService.login(request);
        if (response.getUser() != null) {
            ActivityRole role = ActivityRole.customer;
            String userRole = response.getUser().getRole() != null ? response.getUser().getRole().name() : "customer";
            if ("admin".equalsIgnoreCase(userRole)) role = ActivityRole.admin;
            else if ("staff".equalsIgnoreCase(userRole)) role = ActivityRole.staff;

            userTrackingService.logActivityAsync(
                    response.getUser().getId(), null, httpRequest.getRemoteAddr(), httpRequest.getHeader("User-Agent"),
                    role, "LOGIN", response.getUser().getId(),
                    Map.of("email", response.getUser().getEmail() != null ? response.getUser().getEmail() : "",
                           "role", userRole)
            );
            // Gắn lịch sử xem sách lúc chưa đăng nhập (cùng X-Session-Id) vào tài khoản để dùng cho gợi ý
            userTrackingService.attachGuestSessionToUser(httpRequest.getHeader("X-Session-Id"), response.getUser().getId());
        }
        return ResponseEntity.ok(ApiResponse.success("Đăng nhập thành công!", response));
    }

    /**
     * API Làm mới Access Token khi đã hết hạn bằng Refresh Token.
     * Route công khai (Public).
     */
    @PostMapping("/refresh-token")
    public ResponseEntity<ApiResponse<AuthResponse>> refreshToken(@Valid @RequestBody RefreshTokenRequest request) {
        AuthResponse response = authService.refreshToken(request);
        return ResponseEntity.ok(ApiResponse.success("Cấp mới Access Token thành công!", response));
    }

    /**
     * API Lấy thông tin tài khoản hiện tại đang đăng nhập.
     * Route bảo mật (Yêu cầu đăng nhập).
     */
    @GetMapping("/me")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<UserResponse>> getCurrentUser(
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        UserResponse userResponse = authService.getCurrentUserProfile(userDetails.getId());
        return ResponseEntity.ok(ApiResponse.success("Lấy thông tin người dùng thành công!", userResponse));
    }

    /**
     * API Cập nhật thông tin hồ sơ tài khoản đang đăng nhập.
     */
    @PutMapping({"/profile", "/me"})
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<UserResponse>> updateProfile(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestBody java.util.Map<String, String> body,
            HttpServletRequest httpRequest) {
        UserResponse userResponse = authService.updateProfile(userDetails.getId(), body);
        userTrackingService.logActivityAsync(
                userDetails.getId(), null, httpRequest.getRemoteAddr(), httpRequest.getHeader("User-Agent"),
                ActivityRole.customer, "UPDATE_PROFILE", userDetails.getId(),
                Map.of("fullName", userResponse.getFullName() != null ? userResponse.getFullName() : "",
                       "phone", userResponse.getPhone() != null ? userResponse.getPhone() : "")
        );
        return ResponseEntity.ok(ApiResponse.success("Cập nhật thông tin hồ sơ thành công!", userResponse));
    }

    /**
     * API Thay đổi mật khẩu tài khoản.
     * Route bảo mật (Yêu cầu đăng nhập).
     */
    @RequestMapping(value = "/change-password", method = {RequestMethod.POST, RequestMethod.PUT})
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<Void>> changePassword(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @Valid @RequestBody ChangePasswordRequest request,
            HttpServletRequest httpRequest) {
        authService.changePassword(userDetails.getId(), request);
        userTrackingService.logActivityAsync(
                userDetails.getId(), null, httpRequest.getRemoteAddr(), httpRequest.getHeader("User-Agent"),
                ActivityRole.customer, "CHANGE_PASSWORD", userDetails.getId(),
                Map.of("action", "Thay đổi mật khẩu tài khoản thành công")
        );
        return ResponseEntity.ok(ApiResponse.successMessage("Thay đổi mật khẩu thành công!"));
    }

    /**
     * API Đăng xuất tài khoản khỏi hệ thống và thu hồi refresh token.
     * Cho phép gọi kể cả khi token sắp hết hạn hoặc hết hạn để đảm bảo luôn ghi log và dọn sạch phiên.
     */
    @PostMapping("/logout")
    public ResponseEntity<ApiResponse<Void>> logout(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            HttpServletRequest httpRequest) {
        Long userId = userDetails != null ? userDetails.getId() : null;
        ActivityRole role = ActivityRole.customer;
        if (userDetails != null) {
            String roleName = userDetails.getRoleName();
            if ("ADMIN".equalsIgnoreCase(roleName)) role = ActivityRole.admin;
            else if ("STAFF".equalsIgnoreCase(roleName)) role = ActivityRole.staff;
        }

        if (userId != null) {
            authService.logout(userId);
        }

        userTrackingService.logActivityAsync(
                userId, null, httpRequest.getRemoteAddr(), httpRequest.getHeader("User-Agent"),
                role, "LOGOUT", userId,
                Map.of("action", "Đăng xuất tài khoản thành công",
                       "role", role.name())
        );
        return ResponseEntity.ok(ApiResponse.successMessage("Đăng xuất thành công!"));
    }
}
