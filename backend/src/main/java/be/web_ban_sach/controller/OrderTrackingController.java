package be.web_ban_sach.controller;

import be.web_ban_sach.dto.response.ApiResponse;
import be.web_ban_sach.dto.response.OrderDetailResponse;
import be.web_ban_sach.entity.Order;
import be.web_ban_sach.exception.ResourceNotFoundException;
import be.web_ban_sach.repository.OrderRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping({"/api/orders/track", "/api/v1/orders/track"})
@RequiredArgsConstructor
public class OrderTrackingController {

    private final OrderRepository orderRepository;

    /**
     * Tra cứu vận đơn công khai qua mã đơn hàng và số điện thoại người nhận.
     * GET /api/orders/track?code=ORD-20261028-001&phone=0987654321
     */
    @GetMapping
    @Transactional(readOnly = true)
    public ResponseEntity<ApiResponse<OrderDetailResponse>> trackOrder(
            @RequestParam(required = false) String code,
            @RequestParam(required = false) String orderCode,
            @RequestParam(required = false) String phone) {
        String targetCode = (code != null && !code.isBlank()) ? code : orderCode;
        if (targetCode == null || targetCode.isBlank()) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Vui lòng nhập mã đơn hàng cần tra cứu!"));
        }

        Order order = orderRepository.findByOrderCode(targetCode.trim().toUpperCase())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng với mã: " + targetCode));

        if (phone != null && !phone.isBlank()) {
            String cleanPhone = phone.trim().replaceAll("[^0-9]", "");
            String orderPhone = order.getRecipientPhone().replaceAll("[^0-9]", "");
            if (!orderPhone.endsWith(cleanPhone) && !cleanPhone.endsWith(orderPhone)) {
                return ResponseEntity.badRequest().body(ApiResponse.error("Số điện thoại nhận hàng không khớp với đơn hàng!"));
            }
        }

        return ResponseEntity.ok(ApiResponse.success("Tra cứu đơn hàng thành công!", OrderDetailResponse.fromEntity(order)));
    }
}
