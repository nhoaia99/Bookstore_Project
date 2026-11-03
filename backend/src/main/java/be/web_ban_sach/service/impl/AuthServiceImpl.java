package be.web_ban_sach.service.impl;

import be.web_ban_sach.dto.request.ChangePasswordRequest;
import be.web_ban_sach.dto.request.LoginRequest;
import be.web_ban_sach.dto.request.RefreshTokenRequest;
import be.web_ban_sach.dto.request.RegisterRequest;
import be.web_ban_sach.dto.response.AuthResponse;
import be.web_ban_sach.dto.response.UserResponse;
import be.web_ban_sach.entity.Cart;
import be.web_ban_sach.entity.User;
import be.web_ban_sach.entity.enums.UserRole;
import be.web_ban_sach.entity.enums.UserStatus;
import be.web_ban_sach.exception.BadRequestException;
import be.web_ban_sach.exception.ResourceNotFoundException;
import be.web_ban_sach.exception.UnauthorizedException;
import be.web_ban_sach.repository.CartRepository;
import be.web_ban_sach.repository.UserRepository;
import be.web_ban_sach.security.JwtTokenProvider;
import be.web_ban_sach.service.AuthService;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

/**
 * Cài đặt nghiệp vụ xác thực tài khoản và quản lý phiên đăng nhập JWT.
 */
@Service
@RequiredArgsConstructor
public class AuthServiceImpl implements AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthServiceImpl.class);

    private final UserRepository userRepository;
    private final CartRepository cartRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;

    @Override
    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String normalizedEmail = request.getEmail().trim().toLowerCase();

        // 1. Kiểm tra tính trùng lặp của Email
        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new BadRequestException("Email '" + normalizedEmail + "' đã được sử dụng. Vui lòng chọn email khác!");
        }

        // 2. Kiểm tra tính trùng lặp của Số điện thoại (nếu có cung cấp)
        String trimmedPhone = null;
        if (StringUtils.hasText(request.getPhone())) {
            trimmedPhone = request.getPhone().trim();
            if (userRepository.existsByPhone(trimmedPhone)) {
                throw new BadRequestException("Số điện thoại '" + trimmedPhone + "' đã được đăng ký!");
            }
        }

        // 3. Tạo mới thực thể User với mật khẩu mã hóa BCrypt
        User newUser = User.builder()
                .fullName(request.getFullName().trim())
                .email(normalizedEmail)
                .phone(trimmedPhone)
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .role(UserRole.customer) // Mặc định tài khoản đăng ký là khách hàng
                .status(UserStatus.active)
                .build();

        User savedUser = userRepository.save(newUser);

        // 4. Tự động khởi tạo giỏ hàng trống cho khách hàng mới
        Cart initialCart = Cart.builder()
                .user(savedUser)
                .build();
        cartRepository.save(initialCart);

        // 5. Cấp phát Access Token và Refresh Token
        String accessToken = jwtTokenProvider.generateAccessToken(savedUser);
        String refreshToken = jwtTokenProvider.generateRefreshToken(savedUser);

        savedUser.setRememberToken(refreshToken);
        userRepository.save(savedUser);

        log.info("Đăng ký tài khoản thành công cho email: [{}]", savedUser.getEmail());

        return AuthResponse.builder()
                .accessToken(accessToken)
                .refreshToken(refreshToken)
                .tokenType("Bearer")
                .expiresIn(jwtTokenProvider.getJwtExpirationMs())
                .user(UserResponse.fromEntity(savedUser))
                .build();
    }

    @Override
    @Transactional
    public AuthResponse login(LoginRequest request) {
        String normalizedEmail = request.getEmail().trim().toLowerCase();

        // 1. Tìm người dùng theo email
        User user = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new UnauthorizedException("Email hoặc mật khẩu không chính xác!"));

        // 2. Kiểm tra trạng thái tài khoản
        if (user.getStatus() == UserStatus.banned) {
            throw new UnauthorizedException("Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên để được hỗ trợ!");
        }
        if (user.getStatus() == UserStatus.inactive) {
            throw new UnauthorizedException("Tài khoản chưa được kích hoạt. Vui lòng kiểm tra email để kích hoạt tài khoản!");
        }

        // 3. So khớp mật khẩu với BCrypt
        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw new UnauthorizedException("Email hoặc mật khẩu không chính xác!");
        }

        // 4. Tạo cặp Access Token và Refresh Token mới
        String accessToken = jwtTokenProvider.generateAccessToken(user);
        String refreshToken = jwtTokenProvider.generateRefreshToken(user);

        user.setRememberToken(refreshToken);
        userRepository.save(user);

        log.info("Người dùng [{}] đăng nhập thành công với vai trò [{}]", user.getEmail(), user.getRole());

        return AuthResponse.builder()
                .accessToken(accessToken)
                .refreshToken(refreshToken)
                .tokenType("Bearer")
                .expiresIn(jwtTokenProvider.getJwtExpirationMs())
                .user(UserResponse.fromEntity(user))
                .build();
    }

    @Override
    @Transactional
    public AuthResponse refreshToken(RefreshTokenRequest request) {
        String refreshToken = request.getRefreshToken();

        // 1. Kiểm tra tính hợp lệ về chữ ký và thời hạn của Refresh Token
        if (!jwtTokenProvider.validateToken(refreshToken)) {
            throw new UnauthorizedException("Refresh token không hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại!");
        }

        // 2. Xác minh loại token phải là REFRESH
        String tokenType = jwtTokenProvider.extractTokenType(refreshToken);
        if (!JwtTokenProvider.TOKEN_TYPE_REFRESH.equals(tokenType)) {
            throw new UnauthorizedException("Token được gửi lên không phải là Refresh Token hợp lệ!");
        }

        // 3. Tìm tài khoản người dùng
        String email = jwtTokenProvider.extractEmail(refreshToken);
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new UnauthorizedException("Không tìm thấy người dùng sở hữu token này!"));

        if (user.getStatus() == UserStatus.banned) {
            throw new UnauthorizedException("Tài khoản của bạn đã bị khóa!");
        }

        // 4. Đối chiếu token với rememberToken đã lưu (chống tấn công tái sử dụng token cũ)
        if (user.getRememberToken() != null && !user.getRememberToken().equals(refreshToken)) {
            throw new UnauthorizedException("Refresh token không khớp hoặc đã bị thu hồi. Vui lòng đăng nhập lại!");
        }

        // 5. Cấp cặp Access Token và Refresh Token mới
        String newAccessToken = jwtTokenProvider.generateAccessToken(user);
        String newRefreshToken = jwtTokenProvider.generateRefreshToken(user);

        user.setRememberToken(newRefreshToken);
        userRepository.save(user);

        log.info("Làm mới token thành công cho tài khoản: [{}]", user.getEmail());

        return AuthResponse.builder()
                .accessToken(newAccessToken)
                .refreshToken(newRefreshToken)
                .tokenType("Bearer")
                .expiresIn(jwtTokenProvider.getJwtExpirationMs())
                .user(UserResponse.fromEntity(user))
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public UserResponse getCurrentUserProfile(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy thông tin tài khoản người dùng với ID: " + userId));
        return UserResponse.fromEntity(user);
    }

    @Override
    @Transactional
    public UserResponse updateProfile(Long userId, java.util.Map<String, String> body) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy thông tin tài khoản người dùng với ID: " + userId));
        if (body.get("fullName") != null && !body.get("fullName").isBlank()) {
            user.setFullName(body.get("fullName").trim());
        }
        if (body.containsKey("phone")) {
            user.setPhone(body.get("phone") != null ? body.get("phone").trim() : null);
        }
        if (body.get("avatarUrl") != null && !body.get("avatarUrl").isBlank()) {
            user.setAvatarUrl(body.get("avatarUrl").trim());
        }
        User saved = userRepository.save(user);
        return UserResponse.fromEntity(saved);
    }

    @Override
    @Transactional
    public void changePassword(Long userId, ChangePasswordRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy thông tin tài khoản người dùng với ID: " + userId));

        // 1. Xác thực mật khẩu cũ
        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPasswordHash())) {
            throw new BadRequestException("Mật khẩu hiện tại không chính xác!");
        }

        // 2. Kiểm tra mật khẩu mới và xác nhận mật khẩu
        if (!request.getNewPassword().equals(request.getConfirmPassword())) {
            throw new BadRequestException("Xác nhận mật khẩu mới không khớp!");
        }

        // 3. Mật khẩu mới không được trùng mật khẩu cũ
        if (request.getCurrentPassword().equals(request.getNewPassword())) {
            throw new BadRequestException("Mật khẩu mới không được trùng với mật khẩu hiện tại!");
        }

        // 4. Mã hóa mật khẩu mới và hủy refresh token hiện tại
        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        user.setRememberToken(null);
        userRepository.save(user);

        log.info("Đổi mật khẩu thành công cho tài khoản ID: [{}]", userId);
    }

    @Override
    @Transactional
    public void logout(Long userId) {
        userRepository.findById(userId).ifPresent(user -> {
            user.setRememberToken(null);
            userRepository.save(user);
            log.info("Người dùng [{}] đã đăng xuất khỏi hệ thống", user.getEmail());
        });
    }
}
