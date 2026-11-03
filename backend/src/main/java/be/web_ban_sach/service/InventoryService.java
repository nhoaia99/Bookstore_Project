package be.web_ban_sach.service;

import be.web_ban_sach.dto.request.CreatePurchaseOrderRequest;
import be.web_ban_sach.dto.request.SupplierRequest;
import be.web_ban_sach.dto.response.InventoryMovementResponse;
import be.web_ban_sach.dto.response.PurchaseOrderResponse;
import be.web_ban_sach.dto.response.SupplierResponse;
import be.web_ban_sach.entity.enums.PurchaseOrderStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;

public interface InventoryService {
    List<SupplierResponse> getAllSuppliers();
    SupplierResponse createSupplier(SupplierRequest request);
    SupplierResponse toggleSupplierStatus(Long id, String status);

    Page<PurchaseOrderResponse> getPurchaseOrders(PurchaseOrderStatus status, Pageable pageable);
    PurchaseOrderResponse getPurchaseOrderDetail(Long id);
    PurchaseOrderResponse createPurchaseOrder(CreatePurchaseOrderRequest request, Long creatorId);
    PurchaseOrderResponse approvePurchaseOrder(Long orderId, Long approverId);
    PurchaseOrderResponse cancelPurchaseOrder(Long orderId, String reason);
    PurchaseOrderResponse updatePaymentStatus(Long orderId, String paymentStatus, String paymentMethod, java.math.BigDecimal paidAmount);

    Page<InventoryMovementResponse> getInventoryMovements(Pageable pageable);
}

