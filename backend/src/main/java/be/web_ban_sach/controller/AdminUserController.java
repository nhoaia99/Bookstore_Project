package be.web_ban_sach.controller;

import be.web_ban_sach.dto.response.AdminUserResponse;
import be.web_ban_sach.dto.response.ApiResponse;
import be.web_ban_sach.dto.response.OrderSummaryResponse;
import be.web_ban_sach.entity.Order;
import be.web_ban_sach.entity.User;
import be.web_ban_sach.entity.enums.ActivityRole;
import be.web_ban_sach.entity.enums.UserRole;
import be.web_ban_sach.entity.enums.UserStatus;
import be.web_ban_sach.exception.ResourceNotFoundException;
import be.web_ban_sach.repository.OrderRepository;
import be.web_ban_sach.repository.UserRepository;
import be.web_ban_sach.security.CustomUserDetails;
import be.web_ban_sach.service.UserTrackingService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping({"/api/admin/users", "/api/v1/admin/users"})
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminUserController {

    private final UserRepository userRepository;
    private final OrderRepository orderRepository;
    private final PasswordEncoder passwordEncoder;
    private final UserTrackingService userTrackingService;

    /**
     * Lấy danh sách toàn bộ người dùng trong hệ thống có đếm số đơn hàng.
     * GET /api/admin/users
     */
    @GetMapping
    public ResponseEntity<ApiResponse<List<AdminUserResponse>>> getAllUsers() {
        List<User> users = userRepository.findAll(Sort.by(Sort.Direction.DESC, "id"));
        List<AdminUserResponse> result = users.stream().map(u -> {
            int ordersCount = (int) orderRepository.findByUserIdOrderByCreatedAtDesc(u.getId(), PageRequest.of(0, 1)).getTotalElements();
            return AdminUserResponse.fromEntity(u, ordersCount);
        }).collect(Collectors.toList());

        return ResponseEntity.ok(ApiResponse.success("Lấy danh sách người dùng thành công!", result));
    }

    /**
     * Lấy chi tiết thông tin người dùng và lịch sử mua sắm.
     * GET /api/admin/users/{id}
     */
    @GetMapping("/{id}")
    @org.springframework.transaction.annotation.Transactional(readOnly = true)
    public ResponseEntity<ApiResponse<Map<String, Object>>> getUserDetail(@PathVariable Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng với ID: " + id));

        List<Order> orders = orderRepository.findByUserIdOrderByCreatedAtDesc(id, PageRequest.of(0, 50)).getContent();
        int ordersCount = orders.size();
        BigDecimal totalSpent = orders.stream()
                .filter(o -> o.getOrderStatus() != be.web_ban_sach.entity.enums.OrderStatus.cancelled)
                .map(Order::getTotalAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        List<OrderSummaryResponse> orderResponses = orders.stream()
                .map(OrderSummaryResponse::fromEntity)
                .collect(Collectors.toList());

        Map<String, Object> data = new HashMap<>();
        data.put("user", AdminUserResponse.fromEntity(user, ordersCount));
        data.put("totalSpent", totalSpent);
        data.put("orders", orderResponses);

        return ResponseEntity.ok(ApiResponse.success("Lấy thông tin chi tiết người dùng thành công!", data));
    }

    /**
     * Khóa hoặc Mở khóa tài khoản người dùng (Active / Banned).
     * PATCH /api/admin/users/{id}/status
     */
    @PatchMapping("/{id}/status")
    public ResponseEntity<ApiResponse<AdminUserResponse>> toggleUserStatus(
            @org.springframework.security.core.annotation.AuthenticationPrincipal be.web_ban_sach.security.CustomUserDetails currentUser,
            @PathVariable Long id) {
        if (currentUser != null && currentUser.getId().equals(id)) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Không thể tự khóa tài khoản Quản trị viên đang đăng nhập!"));
        }
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng với ID: " + id));

        if (user.getStatus() == UserStatus.banned) {
            user.setStatus(UserStatus.active);
        } else {
            user.setStatus(UserStatus.banned);
        }

        User saved = userRepository.save(user);
        String actType = saved.getStatus() == UserStatus.banned ? "BAN_USER" : "UNBAN_USER";
        userTrackingService.logActivityAsync(
                currentUser != null ? currentUser.getId() : null, null, "127.0.0.1", "Admin Panel", ActivityRole.admin,
                actType, saved.getId(),
                Map.of("targetUserEmail", saved.getEmail(), "targetFullName", saved.getFullName() != null ? saved.getFullName() : "",
                       "newStatus", saved.getStatus().name())
        );
        int ordersCount = (int) orderRepository.findByUserIdOrderByCreatedAtDesc(id, PageRequest.of(0, 1)).getTotalElements();
        return ResponseEntity.ok(ApiResponse.success("Cập nhật trạng thái người dùng thành công!", AdminUserResponse.fromEntity(saved, ordersCount)));
    }

    /**
     * Cập nhật vai trò người dùng (customer / staff / admin).
     * PUT /api/admin/users/{id}/role
     */
    @PutMapping("/{id}/role")
    public ResponseEntity<ApiResponse<AdminUserResponse>> updateUserRole(
            @org.springframework.security.core.annotation.AuthenticationPrincipal be.web_ban_sach.security.CustomUserDetails currentUser,
            @PathVariable Long id,
            @RequestParam UserRole role) {
        if (currentUser != null && currentUser.getId().equals(id) && role != UserRole.admin) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Không thể tự hạ quyền tài khoản Quản trị viên đang đăng nhập!"));
        }
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng với ID: " + id));

        user.setRole(role);
        User saved = userRepository.save(user);
        userTrackingService.logActivityAsync(
                currentUser != null ? currentUser.getId() : null, null, "127.0.0.1", "Admin Panel", ActivityRole.admin,
                "UPDATE_USER_ROLE", saved.getId(),
                Map.of("targetUserEmail", saved.getEmail(), "newRole", saved.getRole().name())
        );
        int ordersCount = (int) orderRepository.findByUserIdOrderByCreatedAtDesc(id, PageRequest.of(0, 1)).getTotalElements();
        return ResponseEntity.ok(ApiResponse.success("Cập nhật vai trò người dùng thành công!", AdminUserResponse.fromEntity(saved, ordersCount)));
    }

    /**
     * Tạo tài khoản mới từ trang Quản trị.
     * POST /api/admin/users
     */
    @PostMapping
    public ResponseEntity<ApiResponse<AdminUserResponse>> createUser(
            @org.springframework.security.core.annotation.AuthenticationPrincipal be.web_ban_sach.security.CustomUserDetails currentUser,
            @RequestBody Map<String, String> body) {
        String email = body.get("email");
        String fullName = body.get("fullName");
        String phone = body.get("phone");
        String roleStr = body.getOrDefault("role", "customer");
        String password = body.getOrDefault("password", "123456");

        if (email == null || email.isBlank()) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Email không được để trống!"));
        }
        if (userRepository.existsByEmail(email.trim())) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Email '" + email + "' đã tồn tại!"));
        }

        User user = User.builder()
                .fullName(fullName != null ? fullName.trim() : "Người dùng")
                .email(email.trim().toLowerCase())
                .phone(phone != null ? phone.trim() : null)
                .passwordHash(passwordEncoder.encode(password))
                .role(UserRole.valueOf(roleStr.toLowerCase()))
                .status(UserStatus.active)
                .build();

        User saved = userRepository.save(user);
        userTrackingService.logActivityAsync(
                currentUser != null ? currentUser.getId() : null, null, "127.0.0.1", "Admin Panel", ActivityRole.admin,
                "ADMIN_CREATE_USER", saved.getId(),
                Map.of("createdUserEmail", saved.getEmail(), "assignedRole", saved.getRole().name())
        );
        return ResponseEntity.ok(ApiResponse.success("Tạo tài khoản thành công!", AdminUserResponse.fromEntity(saved, 0)));
    }

    /**
     * Cập nhật thông tin người dùng từ trang Quản trị (họ tên, email, sđt, vai trò, trạng thái).
     * PUT /api/admin/users/{id}
     */
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<AdminUserResponse>> updateUser(
            @org.springframework.security.core.annotation.AuthenticationPrincipal be.web_ban_sach.security.CustomUserDetails currentUser,
            @PathVariable Long id,
            @RequestBody Map<String, String> body) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng với ID: " + id));

        if (body.get("fullName") != null && !body.get("fullName").isBlank()) {
            user.setFullName(body.get("fullName").trim());
        }
        if (body.get("email") != null && !body.get("email").isBlank()) {
            String newEmail = body.get("email").trim().toLowerCase();
            if (!newEmail.equalsIgnoreCase(user.getEmail()) && userRepository.existsByEmail(newEmail)) {
                return ResponseEntity.badRequest().body(ApiResponse.error("Email '" + newEmail + "' đã tồn tại!"));
            }
            user.setEmail(newEmail);
        }
        if (body.containsKey("phone")) {
            user.setPhone(body.get("phone") != null ? body.get("phone").trim() : null);
        }
        if (body.get("role") != null && !body.get("role").isBlank()) {
            user.setRole(UserRole.valueOf(body.get("role").trim().toLowerCase()));
        }
        if (body.get("status") != null && !body.get("status").isBlank()) {
            user.setStatus(UserStatus.valueOf(body.get("status").trim().toLowerCase()));
        }
        if (body.get("password") != null && !body.get("password").isBlank()) {
            user.setPasswordHash(passwordEncoder.encode(body.get("password").trim()));
        }

        User saved = userRepository.save(user);
        userTrackingService.logActivityAsync(
                currentUser != null ? currentUser.getId() : null, null, "127.0.0.1", "Admin Panel", ActivityRole.admin,
                "ADMIN_UPDATE_USER", saved.getId(),
                Map.of("targetUserEmail", saved.getEmail(), "role", saved.getRole().name(), "status", saved.getStatus().name())
        );
        int ordersCount = (int) orderRepository.findByUserIdOrderByCreatedAtDesc(id, PageRequest.of(0, 1)).getTotalElements();
        return ResponseEntity.ok(ApiResponse.success("Cập nhật thông tin người dùng thành công!", AdminUserResponse.fromEntity(saved, ordersCount)));
    }

    /**
     * Xóa tài khoản người dùng.
     * DELETE /api/admin/users/{id}
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteUser(
            @org.springframework.security.core.annotation.AuthenticationPrincipal be.web_ban_sach.security.CustomUserDetails currentUser,
            @PathVariable Long id) {
        if (currentUser != null && currentUser.getId().equals(id)) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Không thể tự xóa tài khoản Quản trị viên đang đăng nhập!"));
        }
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng với ID: " + id));
        userRepository.delete(user);
        userTrackingService.logActivityAsync(
                currentUser != null ? currentUser.getId() : null, null, "127.0.0.1", "Admin Panel", ActivityRole.admin,
                "ADMIN_DELETE_USER", id,
                Map.of("deletedEmail", user.getEmail())
        );
        return ResponseEntity.ok(ApiResponse.successMessage("Đã xóa người dùng thành công!"));
    }
}
