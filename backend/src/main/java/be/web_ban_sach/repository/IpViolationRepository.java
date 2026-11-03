package be.web_ban_sach.repository;

import be.web_ban_sach.entity.IpViolation;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;

@Repository
public interface IpViolationRepository extends JpaRepository<IpViolation, Long> {

    Page<IpViolation> findByIpAddressOrderByCreatedAtDesc(String ipAddress, Pageable pageable);

    @Query("SELECT v FROM IpViolation v WHERE " +
           "(:ip IS NULL OR v.ipAddress LIKE %:ip%) AND " +
           "(:violationType IS NULL OR v.violationType = :violationType) AND " +
           "(:fromDate IS NULL OR v.createdAt >= :fromDate) AND " +
           "(:toDate IS NULL OR v.createdAt <= :toDate) " +
           "ORDER BY v.createdAt DESC")
    Page<IpViolation> findByFilters(
            @Param("ip") String ip,
            @Param("violationType") String violationType,
            @Param("fromDate") LocalDateTime fromDate,
            @Param("toDate") LocalDateTime toDate,
            Pageable pageable
    );

    long countByCreatedAtAfter(LocalDateTime since);
}

