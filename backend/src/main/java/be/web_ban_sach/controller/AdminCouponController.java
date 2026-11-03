package be.web_ban_sach.controller;

import be.web_ban_sach.dto.request.CouponRequest;
import be.web_ban_sach.dto.response.ApiResponse;
import be.web_ban_sach.dto.response.CouponResponse;
import be.web_ban_sach.entity.Coupon;
import be.web_ban_sach.entity.enums.ActivityRole;
import be.web_ban_sach.exception.ResourceNotFoundException;
import be.web_ban_sach.repository.CouponRepository;
import be.web_ban_sach.security.CustomUserDetails;
import be.web_ban_sach.service.UserTrackingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping({"/api/admin/coupons", "/api/v1/admin/coupons"})
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
public class AdminCouponController {

    private final CouponRepository couponRepository;
    private final UserTrackingService userTrackingService;

    /**
     * Lấy toàn bộ danh sách mã khuyến mãi trong hệ thống quản trị.
     * GET /api/admin/coupons
     */
    @GetMapping
    public ResponseEntity<ApiResponse<List<CouponResponse>>> getAllCoupons() {
        List<CouponResponse> list = couponRepository.findAll(Sort.by(Sort.Direction.DESC, "id"))
                .stream()
                .map(CouponResponse::fromEntity)
                .collect(Collectors.toList());
        return ResponseEntity.ok(ApiResponse.success("Lấy danh sách mã khuyến mãi thành công!", list));
    }

    /**
     * Tạo mã khuyến mãi mới.
     * POST /api/admin/coupons
     */
    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<CouponResponse>> createCoupon(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @Valid @RequestBody CouponRequest request) {
        String code = request.getCode().trim().toUpperCase();
        if (couponRepository.existsByCode(code)) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Mã khuyến mãi '" + code + "' đã tồn tại!"));
        }

        Coupon coupon = Coupon.builder()
                .code(code)
                .discountType(request.getDiscountType())
                .discountValue(request.getDiscountValue())
                .minOrderValue(request.getMinOrderValue() != null ? request.getMinOrderValue() : BigDecimal.ZERO)
                .maxDiscountAmount(request.getMaxDiscountAmount())
                .usageLimit(request.getUsageLimit())
                .usedCount(0)
                .startDate(request.getStartDate() != null ? request.getStartDate() : LocalDateTime.now())
                .endDate(request.getEndDate() != null ? request.getEndDate() : LocalDateTime.now().plusMonths(1))
                .isActive(request.getIsActive() != null ? request.getIsActive() : true)
                .build();

        Coupon saved = couponRepository.save(coupon);
        userTrackingService.logActivityAsync(
                currentUser != null ? currentUser.getId() : null, null, "127.0.0.1", "Admin Panel", ActivityRole.admin,
                "CREATE_COUPON", saved.getId(),
                Map.of("code", saved.getCode(), "discountType", saved.getDiscountType().name(), "discountValue", saved.getDiscountValue())
        );
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Tạo mã khuyến mãi thành công!", CouponResponse.fromEntity(saved)));
    }

    /**
     * Cập nhật thông tin mã khuyến mãi.
     * PUT /api/admin/coupons/{id}
     */
    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<CouponResponse>> updateCoupon(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable Long id,
            @Valid @RequestBody CouponRequest request) {
        Coupon coupon = couponRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy mã khuyến mãi với ID: " + id));

        String newCode = request.getCode().trim().toUpperCase();
        if (!coupon.getCode().equals(newCode) && couponRepository.existsByCode(newCode)) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Mã khuyến mãi '" + newCode + "' đã tồn tại!"));
        }

        coupon.setCode(newCode);
        coupon.setDiscountType(request.getDiscountType());
        coupon.setDiscountValue(request.getDiscountValue());
        if (request.getMinOrderValue() != null) coupon.setMinOrderValue(request.getMinOrderValue());
        coupon.setMaxDiscountAmount(request.getMaxDiscountAmount());
        coupon.setUsageLimit(request.getUsageLimit());
        if (request.getStartDate() != null) coupon.setStartDate(request.getStartDate());
        if (request.getEndDate() != null) coupon.setEndDate(request.getEndDate());
        if (request.getIsActive() != null) coupon.setIsActive(request.getIsActive());

        Coupon updated = couponRepository.save(coupon);
        userTrackingService.logActivityAsync(
                currentUser != null ? currentUser.getId() : null, null, "127.0.0.1", "Admin Panel", ActivityRole.admin,
                "UPDATE_COUPON", updated.getId(),
                Map.of("code", updated.getCode(), "discountValue", updated.getDiscountValue(), "isActive", updated.getIsActive())
        );
        return ResponseEntity.ok(ApiResponse.success("Cập nhật mã khuyến mãi thành công!", CouponResponse.fromEntity(updated)));
    }

    /**
     * Bật / Tắt trạng thái hoạt động của mã khuyến mãi.
     * PATCH /api/admin/coupons/{id}/toggle-status
     */
    @PatchMapping("/{id}/toggle-status")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<CouponResponse>> toggleStatus(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable Long id) {
        Coupon coupon = couponRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy mã khuyến mãi với ID: " + id));

        coupon.setIsActive(!coupon.getIsActive());
        Coupon updated = couponRepository.save(coupon);
        userTrackingService.logActivityAsync(
                currentUser != null ? currentUser.getId() : null, null, "127.0.0.1", "Admin Panel", ActivityRole.admin,
                "TOGGLE_COUPON_STATUS", updated.getId(),
                Map.of("code", updated.getCode(), "isActive", updated.getIsActive())
        );
        return ResponseEntity.ok(ApiResponse.success("Cập nhật trạng thái thành công!", CouponResponse.fromEntity(updated)));
    }

    /**
     * Xóa mã khuyến mãi.
     * DELETE /api/admin/coupons/{id}
     */
    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Void>> deleteCoupon(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable Long id) {
        if (!couponRepository.existsById(id)) {
            throw new ResourceNotFoundException("Không tìm thấy mã khuyến mãi với ID: " + id);
        }
        couponRepository.deleteById(id);
        userTrackingService.logActivityAsync(
                currentUser != null ? currentUser.getId() : null, null, "127.0.0.1", "Admin Panel", ActivityRole.admin,
                "DELETE_COUPON", id,
                Map.of("couponId", id)
        );
        return ResponseEntity.ok(ApiResponse.success("Xóa mã khuyến mãi thành công!", null));
    }
}
