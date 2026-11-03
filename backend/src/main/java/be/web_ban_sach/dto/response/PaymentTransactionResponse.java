package be.web_ban_sach.dto.response;

import be.web_ban_sach.entity.PaymentTransaction;
import be.web_ban_sach.entity.enums.PaymentGateway;
import be.web_ban_sach.entity.enums.TransactionStatus;
import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * DTO lịch sử giao dịch thanh toán của đơn hàng.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PaymentTransactionResponse {

    private Long id;

    @JsonProperty("transaction_code")
    private String transactionCode;

    private PaymentGateway gateway;

    private BigDecimal amount;

    private TransactionStatus status;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    @JsonProperty("paid_at")
    private LocalDateTime paidAt;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    @JsonProperty("created_at")
    private LocalDateTime createdAt;

    public static PaymentTransactionResponse fromEntity(PaymentTransaction tx) {
        if (tx == null) return null;
        return PaymentTransactionResponse.builder()
                .id(tx.getId())
                .transactionCode(tx.getTransactionCode())
                .gateway(tx.getGateway())
                .amount(tx.getAmount())
                .status(tx.getStatus())
                .paidAt(tx.getPaidAt())
                .createdAt(tx.getCreatedAt())
                .build();
    }
}
