package be.web_ban_sach.dto.response;

import be.web_ban_sach.entity.Coupon;
import be.web_ban_sach.entity.enums.DiscountType;
import com.fasterxml.jackson.annotation.JsonFormat;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CouponResponse {

    private Long id;
    private String code;
    private String title;
    private String description;
    private DiscountType discountType;
    private BigDecimal discountValue;
    private BigDecimal minOrderValue;
    private BigDecimal maxDiscountAmount;
    private Integer usageLimit;
    private Integer usedCount;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime startDate;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime endDate;

    private Boolean isActive;
    private String category; // 'discount' | 'shipping'

    public static CouponResponse fromEntity(Coupon c) {
        if (c == null) return null;

        String cat = (c.getCode() != null && c.getCode().toUpperCase().contains("SHIP")) ? "shipping" : "discount";
        String displayTitle;
        String desc;

        if (c.getDiscountType() == DiscountType.percentage) {
            displayTitle = "Giảm " + c.getDiscountValue().stripTrailingZeros().toPlainString() + "%";
            desc = "Giảm " + c.getDiscountValue().stripTrailingZeros().toPlainString() + "%"
                    + (c.getMaxDiscountAmount() != null ? " tối đa " + c.getMaxDiscountAmount().intValue() + "đ" : "")
                    + " cho đơn hàng từ " + c.getMinOrderValue().intValue() + "đ";
        } else {
            if ("shipping".equals(cat)) {
                displayTitle = "Miễn phí vận chuyển toàn quốc";
                desc = "Giảm " + c.getDiscountValue().intValue() + "đ phí vận chuyển cho đơn hàng từ " + c.getMinOrderValue().intValue() + "đ";
            } else {
                displayTitle = "Giảm " + c.getDiscountValue().intValue() + "đ cho đơn hàng";
                desc = "Giảm " + c.getDiscountValue().intValue() + "đ cho đơn hàng từ " + c.getMinOrderValue().intValue() + "đ";
            }
        }

        return CouponResponse.builder()
                .id(c.getId())
                .code(c.getCode())
                .title(displayTitle)
                .description(desc)
                .discountType(c.getDiscountType())
                .discountValue(c.getDiscountValue())
                .minOrderValue(c.getMinOrderValue())
                .maxDiscountAmount(c.getMaxDiscountAmount())
                .usageLimit(c.getUsageLimit())
                .usedCount(c.getUsedCount())
                .startDate(c.getStartDate())
                .endDate(c.getEndDate())
                .isActive(c.getIsActive())
                .category(cat)
                .build();
    }
}
