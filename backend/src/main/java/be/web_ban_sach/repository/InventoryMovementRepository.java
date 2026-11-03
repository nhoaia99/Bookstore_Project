package be.web_ban_sach.repository;

import be.web_ban_sach.entity.InventoryMovement;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface InventoryMovementRepository extends JpaRepository<InventoryMovement, Long> {
    List<InventoryMovement> findByBookIdOrderByCreatedAtDesc(Long bookId);
    Page<InventoryMovement> findAllByOrderByCreatedAtDesc(Pageable pageable);
}

