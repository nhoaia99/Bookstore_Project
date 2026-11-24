package be.web_ban_sach.controller;

import be.web_ban_sach.dto.request.UserAddressRequest;
import be.web_ban_sach.dto.response.ApiResponse;
import be.web_ban_sach.dto.response.UserAddressResponse;
import be.web_ban_sach.entity.User;
import be.web_ban_sach.entity.UserAddress;
import be.web_ban_sach.entity.enums.ActivityRole;
import be.web_ban_sach.exception.ResourceNotFoundException;
import be.web_ban_sach.repository.UserAddressRepository;
import be.web_ban_sach.repository.UserRepository;
import be.web_ban_sach.security.CustomUserDetails;
import be.web_ban_sach.service.UserTrackingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping({"/api/user-addresses", "/api/v1/user-addresses"})
@RequiredArgsConstructor
@PreAuthorize("isAuthenticated()")
public class UserAddressController {

    private final UserAddressRepository userAddressRepository;
    private final UserRepository userRepository;
    private final UserTrackingService userTrackingService;

    /**
     * Lấy danh sách địa chỉ giao hàng của người dùng đang đăng nhập.
     * GET /api/user-addresses
     */
    @GetMapping
    public ResponseEntity<ApiResponse<List<UserAddressResponse>>> getMyAddresses(
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        Long userId = userDetails.getId();
        List<UserAddressResponse> list = userAddressRepository.findByUserIdOrderByIsDefaultDescCreatedAtDesc(userId)
                .stream()
                .map(UserAddressResponse::fromEntity)
                .collect(Collectors.toList());
        return ResponseEntity.ok(ApiResponse.success("Lấy danh sách địa chỉ thành công!", list));
    }

    /**
     * Thêm mới địa chỉ nhận hàng.
     * POST /api/user-addresses
     */
    @PostMapping
    @Transactional
    public ResponseEntity<ApiResponse<UserAddressResponse>> createAddress(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @Valid @RequestBody UserAddressRequest request) {
        Long userId = userDetails.getId();
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng với ID: " + userId));

        boolean isFirst = userAddressRepository.findByUserId(userId).isEmpty();
        boolean makeDefault = isFirst || Boolean.TRUE.equals(request.getIsDefault());

        if (makeDefault) {
            userAddressRepository.findByUserId(userId).forEach(a -> a.setIsDefault(false));
        }

        UserAddress address = UserAddress.builder()
                .user(user)
                .recipientName(request.getRecipientName())
                .recipientPhone(request.getRecipientPhone())
                .province(request.getProvince())
                .district(districtOrEmpty(request))
                .ward(request.getWard())
                .streetAddress(request.getStreetAddress())
                .isDefault(makeDefault)
                .build();

        UserAddress saved = userAddressRepository.save(address);
        userTrackingService.logActivityAsync(
                userId, null, null, null, ActivityRole.customer,
                "ADD_ADDRESS", saved.getId(),
                Map.of("recipientName", saved.getRecipientName() != null ? saved.getRecipientName() : "",
                       "province", saved.getProvince() != null ? saved.getProvince() : "",
                       "isDefault", saved.getIsDefault())
        );
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Thêm địa chỉ giao hàng thành công!", UserAddressResponse.fromEntity(saved)));
    }

    /**
     * Cập nhật địa chỉ nhận hàng.
     * PUT /api/user-addresses/{id}
     */
    @PutMapping("/{id}")
    @Transactional
    public ResponseEntity<ApiResponse<UserAddressResponse>> updateAddress(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @PathVariable Long id,
            @Valid @RequestBody UserAddressRequest request) {
        Long userId = userDetails.getId();
        UserAddress address = userAddressRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy địa chỉ với ID: " + id));

        if (Boolean.TRUE.equals(request.getIsDefault()) && !Boolean.TRUE.equals(address.getIsDefault())) {
            userAddressRepository.findByUserId(userId).forEach(a -> a.setIsDefault(false));
            address.setIsDefault(true);
        }

        address.setRecipientName(request.getRecipientName());
        address.setRecipientPhone(request.getRecipientPhone());
        address.setProvince(request.getProvince());
        address.setDistrict(districtOrEmpty(request));
        address.setWard(request.getWard());
        address.setStreetAddress(request.getStreetAddress());

        UserAddress updated = userAddressRepository.save(address);
        userTrackingService.logActivityAsync(
                userId, null, null, null, ActivityRole.customer,
                "UPDATE_ADDRESS", updated.getId(),
                Map.of("recipientName", updated.getRecipientName() != null ? updated.getRecipientName() : "",
                       "province", updated.getProvince() != null ? updated.getProvince() : "")
        );
        return ResponseEntity.ok(ApiResponse.success("Cập nhật địa chỉ thành công!", UserAddressResponse.fromEntity(updated)));
    }

    /**
     * Đặt địa chỉ làm mặc định.
     * PATCH /api/user-addresses/{id}/default
     */
    @PatchMapping("/{id}/default")
    @Transactional
    public ResponseEntity<ApiResponse<UserAddressResponse>> setDefaultAddress(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @PathVariable Long id) {
        Long userId = userDetails.getId();
        UserAddress address = userAddressRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy địa chỉ với ID: " + id));

        userAddressRepository.findByUserId(userId).forEach(a -> a.setIsDefault(false));
        address.setIsDefault(true);

        UserAddress updated = userAddressRepository.save(address);
        userTrackingService.logActivityAsync(
                userId, null, null, null, ActivityRole.customer,
                "SET_DEFAULT_ADDRESS", updated.getId(),
                Map.of("addressId", updated.getId())
        );
        return ResponseEntity.ok(ApiResponse.success("Đặt địa chỉ mặc định thành công!", UserAddressResponse.fromEntity(updated)));
    }

    /**
     * Xóa địa chỉ nhận hàng.
     * DELETE /api/user-addresses/{id}
     */
    @DeleteMapping("/{id}")
    @Transactional
    public ResponseEntity<ApiResponse<Void>> deleteAddress(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @PathVariable Long id) {
        Long userId = userDetails.getId();
        UserAddress address = userAddressRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy địa chỉ với ID: " + id));

        boolean wasDefault = Boolean.TRUE.equals(address.getIsDefault());
        userAddressRepository.delete(address);

        if (wasDefault) {
            List<UserAddress> remaining = userAddressRepository.findByUserId(userId);
            if (!remaining.isEmpty()) {
                remaining.get(0).setIsDefault(true);
                userAddressRepository.save(remaining.get(0));
            }
        }

        userTrackingService.logActivityAsync(
                userId, null, null, null, ActivityRole.customer,
                "DELETE_ADDRESS", id,
                Map.of("addressId", id)
        );
        return ResponseEntity.ok(ApiResponse.success("Xóa địa chỉ giao hàng thành công!", null));
    }

    /** Cột district trong DB là NOT NULL nên lưu chuỗi rỗng khi địa chỉ theo địa giới mới không có Quận/Huyện */
    private static String districtOrEmpty(UserAddressRequest request) {
        return request.getDistrict() != null ? request.getDistrict().trim() : "";
    }
}
