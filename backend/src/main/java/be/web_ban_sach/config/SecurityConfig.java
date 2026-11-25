package be.web_ban_sach.config;

import jakarta.servlet.DispatcherType;
import be.web_ban_sach.security.*;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.web.authentication.logout.LogoutFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

/**
 * Cấu hình hệ thống bảo mật Spring Security với cơ chế Stateless JWT.
 * Phân định ranh giới chặt chẽ giữa các route Public, Private Customer và Private Admin/Staff.
 */
@Configuration
@EnableWebSecurity
@EnableMethodSecurity(prePostEnabled = true)
@RequiredArgsConstructor
public class SecurityConfig {

    @Value("${app.cors.allowed-origins:http://localhost:3000,http://localhost:3001,http://localhost:5173,http://localhost:5174,http://127.0.0.1:3000,http://127.0.0.1:3001,http://127.0.0.1:5173,http://127.0.0.1:5174}")
    private List<String> allowedOrigins;

    private final JwtAuthenticationFilter jwtAuthenticationFilter;
    private final SecurityGatekeeperFilter securityGatekeeperFilter;
    private final JwtAuthenticationEntryPoint jwtAuthenticationEntryPoint;
    private final JwtAccessDeniedHandler jwtAccessDeniedHandler;
    private final CustomUserDetailsService userDetailsService;

    /**
     * Thuật toán băm mật khẩu chuẩn BCrypt với độ an toàn cao.
     */
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    /**
     * Quản lý tiến trình xác thực (AuthenticationManager) của Spring Security.
     */
    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration authConfig) throws Exception {
        return authConfig.getAuthenticationManager();
    }

    /**
     * Provider xác thực người dùng dựa trên CustomUserDetailsService và BCryptPasswordEncoder.
     */
    @Bean
    public DaoAuthenticationProvider authenticationProvider() {
        DaoAuthenticationProvider authProvider = new DaoAuthenticationProvider(userDetailsService);
        authProvider.setPasswordEncoder(passwordEncoder());
        return authProvider;
    }

    /**
     * Cấu hình CORS tầng Security cho phép frontend-client (3000/5173), frontend-admin (3001/5174)
     * và các domain production gọi API.
     */
    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOrigins(allowedOrigins);
        configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(List.of("*"));
        configuration.setExposedHeaders(List.of("Authorization", "Content-Disposition", "Link", "X-Total-Count"));
        configuration.setAllowCredentials(true);
        configuration.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }

    /**
     * Chuỗi bộ lọc bảo mật phân quyền hệ thống (SecurityFilterChain).
     */
    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                // Vô hiệu hóa CSRF vì dùng RESTful API Stateless xác thực qua token JWT
                .csrf(AbstractHttpConfigurer::disable)
                // Kích hoạt CORS với cấu hình định nghĩa ở corsConfigurationSource
                .cors(Customizer.withDefaults())
                // Không tạo hoặc lưu trữ HTTP Session
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                // Xử lý ngoại lệ 401 và 403 bằng Custom JSON EntryPoint và AccessDeniedHandler
                .exceptionHandling(exceptions -> exceptions
                        .authenticationEntryPoint(jwtAuthenticationEntryPoint)
                        .accessDeniedHandler(jwtAccessDeniedHandler)
                )
                // Cung cấp AuthenticationProvider
                .authenticationProvider(authenticationProvider())
                // Gắn SecurityGatekeeperFilter làm chốt chặn bảo mật đầu tiên (chống ban IP, rate limit 100 req/min)
                .addFilterBefore(securityGatekeeperFilter, LogoutFilter.class)
                // Gắn JwtAuthenticationFilter trước UsernamePasswordAuthenticationFilter
                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class)
                // Quy tắc phân quyền truy cập (Authorization Rules)
                .authorizeHttpRequests(auth -> auth
                        // Luồng SSE (thông báo admin): request gốc đã được kiểm tra quyền,
                        // lượt dispatch ASYNC khi gửi dữ liệu / đóng kết nối không cần kiểm tra lại
                        .dispatcherTypeMatchers(DispatcherType.ASYNC).permitAll()

                        // -------------------------------------------------------------
                        // 1. PUBLIC ROUTES (Ai cũng có thể truy cập mà không cần Token)
                        // -------------------------------------------------------------
                        // Đăng ký, đăng nhập, làm mới token, đăng xuất, tracking client events
                        .requestMatchers(
                                "/api/v1/auth/register", "/api/v1/auth/login", "/api/v1/auth/refresh-token", "/api/v1/auth/logout",
                                "/api/auth/register", "/api/auth/login", "/api/auth/refresh-token", "/api/auth/logout",
                                "/api/v1/tracking/**", "/api/tracking/**",
                                "/api/chat", "/api/chat/**", "/api/v1/chat", "/api/v1/chat/**"
                        ).permitAll()

                        // Khách gửi form Liên hệ & Góp ý (không cần đăng nhập)
                        .requestMatchers(HttpMethod.POST, "/api/contact", "/api/v1/contact").permitAll()

                        // Đọc thông tin sách, danh mục, tác giả, nhà xuất bản, đánh giá, mã khuyến mãi, tra cứu đơn (Chỉ GET)
                        .requestMatchers(HttpMethod.GET,
                                "/api/v1/books/**", "/api/books/**",
                                "/api/v1/categories/**", "/api/categories/**",
                                "/api/v1/authors/**", "/api/authors/**",
                                "/api/v1/publishers/**", "/api/publishers/**",
                                "/api/v1/reviews/**", "/api/reviews/**",
                                "/api/v1/search/**", "/api/search/**",
                                "/api/v1/recommendations/**", "/api/recommendations/**",
                                "/api/v1/coupons/**", "/api/coupons/**",
                                "/api/v1/orders/track", "/api/orders/track"
                        ).permitAll()

                        // Tài nguyên tĩnh upload, error, Swagger/OpenAPI, Cổng thanh toán IPN Webhook
                        .requestMatchers(
                                "/api/v1/payment/**",
                                "/api/payment/**",
                                "/uploads/**",
                                "/error",
                                "/swagger-ui/**",
                                "/swagger-ui.html",
                                "/v3/api-docs/**"
                        ).permitAll()

                        // -------------------------------------------------------------
                        // 2. PRIVATE ADMIN ONLY (Bảo mật & Quản lý IP, Giới hạn tần suất)
                        // -------------------------------------------------------------
                        .requestMatchers(
                                "/api/v1/admin/security/**",
                                "/api/admin/security/**"
                        ).hasRole("ADMIN")

                        // -------------------------------------------------------------
                        // 2B. PRIVATE ADMIN & STAFF ROUTES (Yêu cầu Role ADMIN hoặc STAFF)
                        // -------------------------------------------------------------
                        .requestMatchers(
                                "/api/v1/admin/**",
                                "/api/admin/**"
                        ).hasAnyRole("ADMIN", "STAFF")

                        // -------------------------------------------------------------
                        // 3. PRIVATE CUSTOMER ROUTES (Yêu cầu role CUSTOMER hoặc đã đăng nhập)
                        // Giỏ hàng, đặt hàng, quản lý profile cá nhân, đổi mật khẩu, gửi đánh giá, địa chỉ
                        // -------------------------------------------------------------
                        .requestMatchers(
                                "/api/v1/cart/**", "/api/cart/**",
                                "/api/v1/orders/**", "/api/orders/**",
                                "/api/v1/profile/**", "/api/profile/**",
                                "/api/v1/wishlists/**", "/api/wishlists/**",
                                "/api/v1/user-addresses/**", "/api/user-addresses/**",
                                "/api/v1/users/**", "/api/users/**",
                                "/api/v1/auth/me", "/api/auth/me",
                                "/api/v1/auth/change-password", "/api/auth/change-password",
                                "/api/v1/auth/logout", "/api/auth/logout"
                        ).hasAnyRole("CUSTOMER", "STAFF", "ADMIN")

                        // Thao tác gửi bài đánh giá mới, sửa, xóa đánh giá
                        .requestMatchers(HttpMethod.POST, "/api/v1/reviews/**", "/api/reviews/**").hasAnyRole("CUSTOMER", "STAFF", "ADMIN")
                        .requestMatchers(HttpMethod.PUT, "/api/v1/reviews/**", "/api/reviews/**").hasAnyRole("CUSTOMER", "STAFF", "ADMIN")
                        .requestMatchers(HttpMethod.DELETE, "/api/v1/reviews/**", "/api/reviews/**").hasAnyRole("CUSTOMER", "STAFF", "ADMIN")

                        // -------------------------------------------------------------
                        // 4. MỌI ROUTE CÒN LẠI (Mặc định yêu cầu xác thực)
                        // -------------------------------------------------------------
                        .anyRequest().authenticated()
                );

        return http.build();
    }
}
