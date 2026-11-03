package be.web_ban_sach.repository;

import be.web_ban_sach.entity.PurchaseOrder;
import be.web_ban_sach.entity.enums.PurchaseOrderStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface PurchaseOrderRepository extends JpaRepository<PurchaseOrder, Long> {
    Optional<PurchaseOrder> findByReceiptCode(String receiptCode);
    Page<PurchaseOrder> findByStatus(PurchaseOrderStatus status, Pageable pageable);
}

