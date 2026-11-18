package be.web_ban_sach.dto.response;

import be.web_ban_sach.entity.Order;
import be.web_ban_sach.entity.enums.OrderStatus;
import be.web_ban_sach.entity.enums.PaymentMethod;
import be.web_ban_sach.entity.enums.PaymentStatus;
import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * DTO tóm tắt đơn hàng hiển thị trong danh sách lịch sử đơn của Khách hàng hoặc Admin Table.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class OrderSummaryResponse {

    private Long id;

    @JsonProperty("order_code")
    private String orderCode;

    @JsonProperty("recipient_name")
    private String recipientName;

    @JsonProperty("recipient_phone")
    private String recipientPhone;

    @JsonProperty("total_amount")
    private BigDecimal totalAmount;

    @JsonProperty("payment_method")
    private PaymentMethod paymentMethod;

    @JsonProperty("payment_status")
    private PaymentStatus paymentStatus;

    @JsonProperty("order_status")
    private OrderStatus orderStatus;

    @JsonProperty("total_items")
    private Integer totalItems;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    @JsonProperty("shipped_at")
    private LocalDateTime shippedAt;

    @JsonProperty("delivery_issue_reported")
    private Boolean deliveryIssueReported;

    @JsonProperty("delivery_issue_reason")
    private String deliveryIssueReason;

    @JsonProperty("admin_delivery_note")
    private String adminDeliveryNote;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    @JsonProperty("created_at")
    private LocalDateTime createdAt;

    public static OrderSummaryResponse fromEntity(Order order) {
        if (order == null) return null;

        int totalCount = 0;
        if (order.getItems() != null) {
            totalCount = order.getItems().stream().mapToInt(item -> item.getQuantity() != null ? item.getQuantity() : 0).sum();
        }

        return OrderSummaryResponse.builder()
                .id(order.getId())
                .orderCode(order.getOrderCode())
                .recipientName(order.getRecipientName())
                .recipientPhone(order.getRecipientPhone())
                .totalAmount(order.getTotalAmount())
                .paymentMethod(order.getPaymentMethod())
                .paymentStatus(order.getPaymentStatus())
                .orderStatus(order.getOrderStatus())
                .totalItems(totalCount)
                .shippedAt(order.getShippedAt())
                .deliveryIssueReported(Boolean.TRUE.equals(order.getDeliveryIssueReported()))
                .deliveryIssueReason(order.getDeliveryIssueReason())
                .adminDeliveryNote(order.getAdminDeliveryNote())
                .createdAt(order.getCreatedAt())
                .build();
    }
}
