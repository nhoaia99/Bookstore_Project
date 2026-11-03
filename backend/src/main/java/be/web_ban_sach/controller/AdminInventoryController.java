package be.web_ban_sach.controller;

import be.web_ban_sach.dto.request.CreatePurchaseOrderRequest;
import be.web_ban_sach.dto.request.SupplierRequest;
import be.web_ban_sach.dto.response.*;
import be.web_ban_sach.entity.enums.ActivityRole;
import be.web_ban_sach.entity.enums.PurchaseOrderStatus;
import be.web_ban_sach.security.CustomUserDetails;
import be.web_ban_sach.service.InventoryService;
import be.web_ban_sach.service.UserTrackingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping({"/api/admin/inventory", "/api/v1/admin/inventory"})
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
public class AdminInventoryController {

    private final InventoryService inventoryService;
    private final UserTrackingService userTrackingService;

    @GetMapping("/suppliers")
    public ResponseEntity<ApiResponse<List<SupplierResponse>>> getAllSuppliers() {
        return ResponseEntity.ok(ApiResponse.success("Lấy danh sách nhà cung cấp thành công!", inventoryService.getAllSuppliers()));
    }

    @PostMapping("/suppliers")
    public ResponseEntity<ApiResponse<SupplierResponse>> createSupplier(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @Valid @RequestBody SupplierRequest request) {
        SupplierResponse res = inventoryService.createSupplier(request);
        ActivityRole role = (currentUser != null && currentUser.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN")))
                ? ActivityRole.admin : ActivityRole.staff;
        Long userId = currentUser != null ? currentUser.getId() : null;
        userTrackingService.logActivityAsync(
                userId, null, "127.0.0.1", "Admin Panel", role,
                "CREATE_SUPPLIER", res.getId(),
                java.util.Map.of("supplierCode", res.getCode(), "supplierName", res.getName(), "phone", res.getPhone() != null ? res.getPhone() : "")
        );
        return ResponseEntity.ok(ApiResponse.success("Thêm nhà cung cấp mới thành công!", res));
    }

    @PatchMapping("/suppliers/{id}/toggle-status")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<SupplierResponse>> toggleSupplierStatus(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable Long id,
            @RequestParam(required = false) String status
    ) {
        SupplierResponse res = inventoryService.toggleSupplierStatus(id, status);
        Long userId = currentUser != null ? currentUser.getId() : null;
        userTrackingService.logActivityAsync(
                userId, null, "127.0.0.1", "Admin Panel", ActivityRole.admin,
                "TOGGLE_SUPPLIER_STATUS", res.getId(),
                java.util.Map.of("supplierCode", res.getCode(), "supplierName", res.getName(), "status", res.getStatus())
        );
        String msg = "active".equalsIgnoreCase(res.getStatus())
                ? "Khôi phục hợp tác với nhà cung cấp [" + res.getName() + "] thành công!"
                : "Đã tạm ngừng hợp tác với nhà cung cấp [" + res.getName() + "]!";
        return ResponseEntity.ok(ApiResponse.success(msg, res));
    }

    @GetMapping("/receipts")
    public ResponseEntity<ApiResponse<Page<PurchaseOrderResponse>>> getPurchaseOrders(
            @RequestParam(required = false) PurchaseOrderStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "15") int size
    ) {
        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        return ResponseEntity.ok(ApiResponse.success("Lấy danh sách phiếu nhập kho thành công!", inventoryService.getPurchaseOrders(status, pageable)));
    }

    @GetMapping("/receipts/{id}")
    public ResponseEntity<ApiResponse<PurchaseOrderResponse>> getPurchaseOrderDetail(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success("Lấy chi tiết phiếu nhập kho thành công!", inventoryService.getPurchaseOrderDetail(id)));
    }

    @PostMapping("/receipts")
    public ResponseEntity<ApiResponse<PurchaseOrderResponse>> createPurchaseOrder(
            @Valid @RequestBody CreatePurchaseOrderRequest request,
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        Long creatorId = currentUser != null ? currentUser.getId() : null;
        PurchaseOrderResponse res = inventoryService.createPurchaseOrder(request, creatorId);
        ActivityRole role = (currentUser != null && currentUser.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN")))
                ? ActivityRole.admin : ActivityRole.staff;
        userTrackingService.logActivityAsync(
                creatorId, null, "127.0.0.1", "Admin Panel", role,
                "CREATE_PURCHASE_ORDER", res.getId(),
                java.util.Map.of("receiptCode", res.getReceiptCode() != null ? res.getReceiptCode() : "",
                                 "supplierName", res.getSupplierName() != null ? res.getSupplierName() : "",
                                 "totalAmount", res.getTotalAmount() != null ? res.getTotalAmount() : 0,
                                 "status", res.getStatus() != null ? res.getStatus().name() : "")
        );
        return ResponseEntity.ok(ApiResponse.success("Tạo phiếu nhập kho thành công!", res));
    }

    @PatchMapping("/receipts/{id}/approve")
    public ResponseEntity<ApiResponse<PurchaseOrderResponse>> approvePurchaseOrder(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        Long approverId = currentUser != null ? currentUser.getId() : null;
        PurchaseOrderResponse res = inventoryService.approvePurchaseOrder(id, approverId);
        ActivityRole role = (currentUser != null && currentUser.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN")))
                ? ActivityRole.admin : ActivityRole.staff;
        userTrackingService.logActivityAsync(
                approverId, null, "127.0.0.1", "Admin Panel", role,
                "APPROVE_PURCHASE_ORDER", id,
                java.util.Map.of("receiptCode", res.getReceiptCode() != null ? res.getReceiptCode() : "",
                                 "supplierName", res.getSupplierName() != null ? res.getSupplierName() : "",
                                 "totalAmount", res.getTotalAmount() != null ? res.getTotalAmount() : 0,
                                 "status", "completed")
        );
        return ResponseEntity.ok(ApiResponse.success("Duyệt hoàn thành phiếu nhập kho thành công!", res));
    }

    @PatchMapping("/receipts/{id}/cancel")
    public ResponseEntity<ApiResponse<PurchaseOrderResponse>> cancelPurchaseOrder(
            @PathVariable Long id,
            @RequestParam(required = false) String reason,
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        Long userId = currentUser != null ? currentUser.getId() : null;
        PurchaseOrderResponse res = inventoryService.cancelPurchaseOrder(id, reason);
        ActivityRole role = (currentUser != null && currentUser.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN")))
                ? ActivityRole.admin : ActivityRole.staff;
        userTrackingService.logActivityAsync(
                userId, null, "127.0.0.1", "Admin Panel", role,
                "CANCEL_PURCHASE_ORDER", id,
                java.util.Map.of("receiptCode", res.getReceiptCode() != null ? res.getReceiptCode() : "",
                                 "supplierName", res.getSupplierName() != null ? res.getSupplierName() : "",
                                 "reason", reason != null ? reason : "Quản trị viên từ chối")
        );
        return ResponseEntity.ok(ApiResponse.success("Đã từ chối / hủy phiếu nhập kho thành công!", res));
    }

    @PatchMapping("/receipts/{id}/payment-status")
    public ResponseEntity<ApiResponse<PurchaseOrderResponse>> updatePaymentStatus(
            @PathVariable Long id,
            @RequestParam String paymentStatus,
            @RequestParam(required = false) String paymentMethod,
            @RequestParam(required = false) java.math.BigDecimal paidAmount,
            @RequestParam(required = false) String rollbackReason,
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        Long userId = currentUser != null ? currentUser.getId() : null;

        // KIỂM TRA QUYỀN HẠN: Nếu hủy thanh toán (chuyển về unpaid), BẮT BUỘC phải là ADMIN
        boolean isAdmin = currentUser != null && currentUser.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
        if ("unpaid".equalsIgnoreCase(paymentStatus)) {
            if (!isAdmin) {
                throw new be.web_ban_sach.exception.ForbiddenException("Chỉ Quản trị viên (Admin) mới có thẩm quyền hủy xác nhận thanh toán đã chi!");
            }
        }

        PurchaseOrderResponse res = inventoryService.updatePaymentStatus(id, paymentStatus, paymentMethod, paidAmount);
        ActivityRole role = isAdmin ? ActivityRole.admin : ActivityRole.staff;
        String actionType = "unpaid".equalsIgnoreCase(paymentStatus) ? "ROLLBACK_PURCHASE_ORDER_PAYMENT" : "UPDATE_PURCHASE_ORDER_PAYMENT";

        Map<String, Object> meta = new java.util.HashMap<>();
        meta.put("receiptCode", res.getReceiptCode() != null ? res.getReceiptCode() : "");
        meta.put("paymentStatus", paymentStatus);
        meta.put("paymentMethod", paymentMethod != null ? paymentMethod : "");
        if (rollbackReason != null && !rollbackReason.isBlank()) {
            meta.put("rollbackReason", rollbackReason);
        }

        userTrackingService.logActivityAsync(
                userId, null, "127.0.0.1", "Admin Panel", role,
                actionType, id,
                meta
        );
        return ResponseEntity.ok(ApiResponse.success("Cập nhật trạng thái thanh toán phiếu nhập kho thành công!", res));
    }

    @GetMapping("/movements")
    public ResponseEntity<ApiResponse<Page<InventoryMovementResponse>>> getInventoryMovements(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        Pageable pageable = PageRequest.of(page, size);
        return ResponseEntity.ok(ApiResponse.success("Lấy sổ nhật ký biến động kho thành công!", inventoryService.getInventoryMovements(pageable)));
    }
}

