package be.web_ban_sach.controller;

import be.web_ban_sach.dto.response.ApiResponse;
import be.web_ban_sach.dto.response.CouponResponse;
import be.web_ban_sach.entity.Coupon;
import be.web_ban_sach.entity.enums.ActivityRole;
import be.web_ban_sach.entity.enums.DiscountType;
import be.web_ban_sach.repository.CouponRepository;
import be.web_ban_sach.security.CustomUserDetails;
import be.web_ban_sach.service.UserTrackingService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping({"/api/coupons", "/api/v1/coupons"})
@RequiredArgsConstructor
public class CouponController {

    private final CouponRepository couponRepository;
    private final UserTrackingService userTrackingService;

    /**
     * Lấy danh sách mã khuyến mãi đang hoạt động và còn hạn sử dụng.
     * GET /api/coupons
     */
    @GetMapping
    public ResponseEntity<ApiResponse<List<CouponResponse>>> getActiveCoupons() {
        LocalDateTime now = LocalDateTime.now();
        List<CouponResponse> list = couponRepository.findByIsActiveTrueOrderByCreatedAtDesc().stream()
                .filter(c -> (c.getStartDate() == null || !c.getStartDate().isAfter(now)) &&
                             (c.getEndDate() == null || !c.getEndDate().isBefore(now)))
                .map(CouponResponse::fromEntity)
                .collect(Collectors.toList());
        return ResponseEntity.ok(ApiResponse.success("Lấy danh sách mã khuyến mãi thành công!", list));
    }

    /**
     * Kiểm tra tính hợp lệ của mã giảm giá với số tiền đơn hàng.
     * GET /api/coupons/validate?code=BOOKSTORE20&subtotal=200000
     */
    @GetMapping("/validate")
    public ResponseEntity<ApiResponse<Map<String, Object>>> validateCoupon(
            @RequestParam String code,
            @RequestParam(defaultValue = "0") BigDecimal subtotal,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        
        Coupon coupon = couponRepository.findByCode(code.trim().toUpperCase())
                .orElse(null);

        Map<String, Object> result = new HashMap<>();

        if (coupon == null || !coupon.getIsActive()) {
            result.put("valid", false);
            result.put("message", "Mã giảm giá không tồn tại hoặc đã hết hiệu lực.");
            return ResponseEntity.ok(ApiResponse.success("Mã giảm giá không hợp lệ!", result));
        }

        LocalDateTime now = LocalDateTime.now();
        if ((coupon.getStartDate() != null && coupon.getStartDate().isAfter(now)) ||
            (coupon.getEndDate() != null && coupon.getEndDate().isBefore(now))) {
            result.put("valid", false);
            result.put("message", "Mã giảm giá đã hết hạn sử dụng.");
            return ResponseEntity.ok(ApiResponse.success("Mã giảm giá hết hạn!", result));
        }

        if (coupon.getUsageLimit() != null && coupon.getUsedCount() >= coupon.getUsageLimit()) {
            result.put("valid", false);
            result.put("message", "Mã giảm giá đã hết lượt sử dụng.");
            return ResponseEntity.ok(ApiResponse.success("Hết lượt dùng!", result));
        }

        if (subtotal.compareTo(coupon.getMinOrderValue()) < 0) {
            result.put("valid", false);
            result.put("message", "Đơn hàng tối thiểu để áp dụng mã là " + coupon.getMinOrderValue().intValue() + "đ.");
            return ResponseEntity.ok(ApiResponse.success("Chưa đạt giá trị tối thiểu!", result));
        }

        BigDecimal discountAmount;
        if (coupon.getDiscountType() == DiscountType.percentage) {
            discountAmount = subtotal.multiply(coupon.getDiscountValue()).divide(BigDecimal.valueOf(100));
            if (coupon.getMaxDiscountAmount() != null && discountAmount.compareTo(coupon.getMaxDiscountAmount()) > 0) {
                discountAmount = coupon.getMaxDiscountAmount();
            }
        } else {
            discountAmount = coupon.getDiscountValue();
            if (discountAmount.compareTo(subtotal) > 0) {
                discountAmount = subtotal;
            }
        }

        result.put("valid", true);
        result.put("message", "Áp dụng mã giảm giá thành công!");
        result.put("coupon", CouponResponse.fromEntity(coupon));
        result.put("discountAmount", discountAmount);

        userTrackingService.logActivityAsync(
                userDetails != null ? userDetails.getId() : null, null, null, null,
                ActivityRole.customer, "APPLY_COUPON", coupon.getId(),
                Map.of("code", coupon.getCode(), "discountAmount", discountAmount, "subtotal", subtotal)
        );

        return ResponseEntity.ok(ApiResponse.success("Áp dụng mã thành công!", result));
    }
}
