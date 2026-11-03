package be.web_ban_sach.dto.response;

import be.web_ban_sach.entity.enums.PurchaseOrderStatus;
import be.web_ban_sach.entity.enums.PurchasePaymentStatus;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PurchaseOrderResponse {
    private Long id;
    private String receiptCode;
    private Long supplierId;
    private String supplierName;
    private String supplierCode;
    private Long creatorId;
    private String creatorName;
    private Long approverId;
    private String approverName;
    private PurchaseOrderStatus status;
    private Integer totalProducts;
    private Integer totalItems;
    private BigDecimal subtotalAmount;
    private BigDecimal discountRate;
    private BigDecimal discountAmount;
    private BigDecimal taxAmount;
    private BigDecimal totalAmount;
    private PurchasePaymentStatus paymentStatus;
    private BigDecimal paidAmount;
    private String paymentMethod;
    private String note;
    private LocalDateTime receivedAt;
    private LocalDateTime createdAt;
    private List<PurchaseOrderItemResponse> items;
}

