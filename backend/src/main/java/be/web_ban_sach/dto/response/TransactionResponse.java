package be.web_ban_sach.dto.response;

import be.web_ban_sach.entity.PaymentTransaction;
import be.web_ban_sach.entity.enums.PaymentGateway;
import be.web_ban_sach.entity.enums.TransactionStatus;
import com.fasterxml.jackson.annotation.JsonFormat;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TransactionResponse {

    private Long id;
    private Long orderId;
    private String orderCode;
    private String transactionCode;
    private PaymentGateway gateway;
    private String gatewayName;
    private BigDecimal amount;
    private TransactionStatus status;
    private String responsePayload;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime paidAt;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime createdAt;

    public static TransactionResponse fromEntity(PaymentTransaction t) {
        if (t == null) return null;
        String name;
        if (t.getGateway() == null) name = "Khác";
        else switch (t.getGateway()) {
            case vnpay -> name = "VNPay QR / Thẻ ATM";
            case momo -> name = "Ví Điện Tử MoMo";
            case zalopay -> name = "Ví ZaloPay";
            case manual_bank -> name = "Chuyển Khoản VietQR (MBBank)";
            default -> name = t.getGateway().name();
        }

        return TransactionResponse.builder()
                .id(t.getId())
                .orderId(t.getOrder() != null ? t.getOrder().getId() : null)
                .orderCode(t.getOrder() != null ? t.getOrder().getOrderCode() : "")
                .transactionCode(t.getTransactionCode())
                .gateway(t.getGateway())
                .gatewayName(name)
                .amount(t.getAmount())
                .status(t.getStatus())
                .responsePayload(t.getResponsePayload())
                .paidAt(t.getPaidAt())
                .createdAt(t.getCreatedAt())
                .build();
    }
}
