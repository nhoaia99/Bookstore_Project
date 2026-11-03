package be.web_ban_sach.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.*;

import java.math.BigDecimal;

/**
 * DTO trả về thông tin chuyển hướng đến cổng thanh toán VNPay.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VnPayResponse {

    @JsonProperty("payment_url")
    private String paymentUrl;

    @JsonProperty("order_code")
    private String orderCode;

    private BigDecimal amount;
}
