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
import java.util.ArrayList;
import java.util.List;

/**
 * DTO chi tiết toàn diện của đơn hàng.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class OrderDetailResponse {

    private Long id;

    @JsonProperty("order_code")
    private String orderCode;

    @JsonProperty("user_id")
    private Long userId;

    @JsonProperty("recipient_name")
    private String recipientName;

    @JsonProperty("recipient_phone")
    private String recipientPhone;

    @JsonProperty("shipping_address")
    private String shippingAddress;

    private BigDecimal subtotal;

    @JsonProperty("shipping_fee")
    private BigDecimal shippingFee;

    @JsonProperty("discount_amount")
    private BigDecimal discountAmount;

    @JsonProperty("total_amount")
    private BigDecimal totalAmount;

    @JsonProperty("payment_method")
    private PaymentMethod paymentMethod;

    @JsonProperty("payment_status")
    private PaymentStatus paymentStatus;

    @JsonProperty("order_status")
    private OrderStatus orderStatus;

    @JsonProperty("customer_notes")
    private String customerNotes;

    @JsonProperty("cancelled_reason")
    private String cancelledReason;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    @JsonProperty("shipped_at")
    private LocalDateTime shippedAt;

    @JsonProperty("delivery_issue_reported")
    private Boolean deliveryIssueReported;

    @JsonProperty("delivery_issue_reason")
    private String deliveryIssueReason;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    @JsonProperty("delivery_issue_reported_at")
    private LocalDateTime deliveryIssueReportedAt;

    @JsonProperty("admin_delivery_note")
    private String adminDeliveryNote;

    @JsonProperty("payment_url")
    private String paymentUrl;

    @Builder.Default
    private List<OrderItemResponse> items = new ArrayList<>();

    @Builder.Default
    private List<PaymentTransactionResponse> transactions = new ArrayList<>();

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    @JsonProperty("created_at")
    private LocalDateTime createdAt;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    @JsonProperty("updated_at")
    private LocalDateTime updatedAt;

    public static OrderDetailResponse fromEntity(Order order) {
        if (order == null) return null;

        List<OrderItemResponse> itemResponses = new ArrayList<>();
        if (order.getItems() != null) {
            itemResponses = order.getItems().stream().map(OrderItemResponse::fromEntity).toList();
        }

        List<PaymentTransactionResponse> txResponses = new ArrayList<>();
        if (order.getTransactions() != null) {
            txResponses = order.getTransactions().stream().map(PaymentTransactionResponse::fromEntity).toList();
        }

        return OrderDetailResponse.builder()
                .id(order.getId())
                .orderCode(order.getOrderCode())
                .userId(order.getUser() != null ? order.getUser().getId() : null)
                .recipientName(order.getRecipientName())
                .recipientPhone(order.getRecipientPhone())
                .shippingAddress(order.getShippingAddress())
                .subtotal(order.getSubtotal())
                .shippingFee(order.getShippingFee())
                .discountAmount(order.getDiscountAmount())
                .totalAmount(order.getTotalAmount())
                .paymentMethod(order.getPaymentMethod())
                .paymentStatus(order.getPaymentStatus())
                .orderStatus(order.getOrderStatus())
                .customerNotes(order.getCustomerNotes())
                .cancelledReason(order.getCancelledReason())
                .shippedAt(order.getShippedAt())
                .deliveryIssueReported(Boolean.TRUE.equals(order.getDeliveryIssueReported()))
                .deliveryIssueReason(order.getDeliveryIssueReason())
                .deliveryIssueReportedAt(order.getDeliveryIssueReportedAt())
                .adminDeliveryNote(order.getAdminDeliveryNote())
                .items(itemResponses)
                .transactions(txResponses)
                .createdAt(order.getCreatedAt())
                .updatedAt(order.getUpdatedAt())
                .build();
    }
}
