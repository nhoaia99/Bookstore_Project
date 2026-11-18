package be.web_ban_sach.repository;

import be.web_ban_sach.entity.Order;
import be.web_ban_sach.entity.enums.OrderStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface OrderRepository extends JpaRepository<Order, Long>, JpaSpecificationExecutor<Order> {

    Optional<Order> findByOrderCode(String orderCode);

    boolean existsByOrderCode(String orderCode);

    Page<Order> findByUserIdOrderByCreatedAtDesc(Long userId, Pageable pageable);

    Page<Order> findByUserIdAndOrderStatusOrderByCreatedAtDesc(Long userId, OrderStatus orderStatus, Pageable pageable);

    /**
     * Tính tổng doanh thu thực tế (đã thanh toán hoặc hoàn tất, loại trừ đơn hủy và hoàn tiền) trong khoảng thời gian.
     */
    @Query("SELECT COALESCE(SUM(o.totalAmount), 0) FROM Order o " +
           "WHERE o.createdAt >= :startDate AND o.createdAt <= :endDate " +
           "AND o.orderStatus != be.web_ban_sach.entity.enums.OrderStatus.cancelled " +
           "AND (o.paymentStatus IS NULL OR o.paymentStatus != be.web_ban_sach.entity.enums.PaymentStatus.refunded) " +
           "AND (o.paymentStatus = be.web_ban_sach.entity.enums.PaymentStatus.paid OR o.orderStatus = be.web_ban_sach.entity.enums.OrderStatus.completed)")
    BigDecimal sumRevenueBetweenDates(@Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate);

    /**
     * Đếm số lượng đơn hàng mới cần xử lý (trạng thái pending hoặc confirmed).
     */
    @Query("SELECT COUNT(o.id) FROM Order o WHERE o.orderStatus IN (be.web_ban_sach.entity.enums.OrderStatus.pending, be.web_ban_sach.entity.enums.OrderStatus.confirmed)")
    Long countPendingOrders();

    /**
     * Thống kê doanh thu thực tế và số lượng đơn hàng theo từng ngày từ startDate đến nay.
     */
    @Query("SELECT FUNCTION('DATE', o.createdAt), COALESCE(SUM(o.totalAmount), 0), COUNT(o.id) " +
           "FROM Order o " +
           "WHERE o.createdAt >= :startDate " +
           "AND o.orderStatus != be.web_ban_sach.entity.enums.OrderStatus.cancelled " +
           "AND (o.paymentStatus IS NULL OR o.paymentStatus != be.web_ban_sach.entity.enums.PaymentStatus.refunded) " +
           "AND (o.paymentStatus = be.web_ban_sach.entity.enums.PaymentStatus.paid OR o.orderStatus = be.web_ban_sach.entity.enums.OrderStatus.completed) " +
           "GROUP BY FUNCTION('DATE', o.createdAt) ORDER BY FUNCTION('DATE', o.createdAt) ASC")
    List<Object[]> getDailyRevenueSinceDate(@Param("startDate") LocalDateTime startDate);

    /**
     * Tìm các đơn hàng đang giao (shipping) quá hạn 7 ngày và không có khiếu nại để tự động hoàn tất.
     */
    @Query("SELECT o FROM Order o WHERE o.orderStatus = be.web_ban_sach.entity.enums.OrderStatus.shipping " +
           "AND (o.deliveryIssueReported IS NULL OR o.deliveryIssueReported = false) " +
           "AND COALESCE(o.shippedAt, o.updatedAt) <= :cutoffTime")
    List<Order> findOrdersForAutoCompletion(@Param("cutoffTime") LocalDateTime cutoffTime);
}
