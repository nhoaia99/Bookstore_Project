package be.web_ban_sach.controller;

import be.web_ban_sach.dto.response.ApiResponse;
import be.web_ban_sach.dto.response.TransactionResponse;
import be.web_ban_sach.entity.PaymentTransaction;
import be.web_ban_sach.entity.enums.ActivityRole;
import be.web_ban_sach.entity.enums.PaymentGateway;
import be.web_ban_sach.entity.enums.TransactionStatus;
import be.web_ban_sach.exception.ResourceNotFoundException;
import be.web_ban_sach.repository.PaymentTransactionRepository;
import be.web_ban_sach.security.CustomUserDetails;
import be.web_ban_sach.service.UserTrackingService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping({"/api/admin/transactions", "/api/v1/admin/transactions"})
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
public class AdminTransactionController {

    private final PaymentTransactionRepository paymentTransactionRepository;
    private final UserTrackingService userTrackingService;

    /**
     * Lấy danh sách toàn bộ giao dịch thanh toán.
     * GET /api/admin/transactions
     */
    @GetMapping
    public ResponseEntity<ApiResponse<List<TransactionResponse>>> getAllTransactions(
            @RequestParam(required = false) PaymentGateway gateway,
            @RequestParam(required = false) TransactionStatus status) {
        
        List<PaymentTransaction> all = paymentTransactionRepository.findAll(Sort.by(Sort.Direction.DESC, "id"));

        List<TransactionResponse> result = all.stream()
                .filter(t -> gateway == null || t.getGateway() == gateway)
                .filter(t -> status == null || t.getStatus() == status)
                .map(TransactionResponse::fromEntity)
                .collect(Collectors.toList());

        return ResponseEntity.ok(ApiResponse.success("Lấy danh sách giao dịch thành công!", result));
    }

    /**
     * Đổi trạng thái giao dịch (ví dụ: hoàn tiền hoặc xác nhận thủ công).
     * PATCH /api/admin/transactions/{id}/status
     */
    @PatchMapping("/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<TransactionResponse>> updateStatus(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable Long id,
            @RequestParam TransactionStatus status) {
        PaymentTransaction txn = paymentTransactionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy giao dịch với ID: " + id));

        txn.setStatus(status);
        PaymentTransaction saved = paymentTransactionRepository.save(txn);
        Long userId = currentUser != null ? currentUser.getId() : null;
        userTrackingService.logActivityAsync(
                userId, null, "127.0.0.1", "Admin Panel", ActivityRole.admin,
                "UPDATE_TRANSACTION_STATUS", id,
                Map.of("transactionId", id, "status", status.name(), "amount", txn.getAmount() != null ? txn.getAmount() : 0)
        );
        return ResponseEntity.ok(ApiResponse.success("Cập nhật trạng thái giao dịch thành công!", TransactionResponse.fromEntity(saved)));
    }
}
