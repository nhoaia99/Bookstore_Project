package be.web_ban_sach.repository;

import be.web_ban_sach.entity.Order;
import be.web_ban_sach.entity.OrderItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface OrderItemRepository extends JpaRepository<OrderItem, Long> {

    List<OrderItem> findByOrderId(Long orderId);

    /**
     * Tìm danh sách đơn hàng đã mua thành công của một người dùng có chứa cuốn sách này.
     * Dùng để xác thực cờ 'is_verified_purchase = true' khi gửi bài đánh giá.
     */
    @Query("SELECT oi.order FROM OrderItem oi WHERE oi.book.id = :bookId AND oi.order.user.id = :userId AND oi.order.orderStatus IN ('completed', 'shipping', 'processing', 'confirmed')")
    List<Order> findPurchasedOrders(@Param("userId") Long userId, @Param("bookId") Long bookId);
}
