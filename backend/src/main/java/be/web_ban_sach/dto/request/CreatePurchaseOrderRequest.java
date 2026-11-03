package be.web_ban_sach.dto.request;

import be.web_ban_sach.entity.enums.PurchaseOrderStatus;
import be.web_ban_sach.entity.enums.PurchasePaymentStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.*;

import java.math.BigDecimal;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CreatePurchaseOrderRequest {
    @NotNull(message = "Vui lòng chọn Nhà cung cấp")
    private Long supplierId;

    private String receiptCode;

    @Builder.Default
    private PurchaseOrderStatus status = PurchaseOrderStatus.completed;

    @Builder.Default
    private PurchasePaymentStatus paymentStatus = PurchasePaymentStatus.unpaid;

    @Builder.Default
    private String paymentMethod = "bank_transfer";

    private BigDecimal discountRate;

    private BigDecimal taxAmount;

    private String note;

    @NotEmpty(message = "Danh sách mặt hàng nhập không được để trống")
    @Valid
    private List<PurchaseOrderItemRequest> items;
}

