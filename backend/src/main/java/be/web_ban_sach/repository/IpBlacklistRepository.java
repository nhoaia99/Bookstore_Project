package be.web_ban_sach.repository;

import be.web_ban_sach.entity.IpBlacklist;
import be.web_ban_sach.entity.enums.BanStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface IpBlacklistRepository extends JpaRepository<IpBlacklist, Long> {

    Optional<IpBlacklist> findByIpAddress(String ipAddress);

    List<IpBlacklist> findAllByBanStatus(BanStatus banStatus);

    Page<IpBlacklist> findByIpAddressContainingAndBanStatus(String ipAddress, BanStatus banStatus, Pageable pageable);

    Page<IpBlacklist> findByIpAddressContaining(String ipAddress, Pageable pageable);

    Page<IpBlacklist> findByBanStatus(BanStatus banStatus, Pageable pageable);

    Page<IpBlacklist> findAllByOrderByUpdatedAtDesc(Pageable pageable);

    @Query("SELECT COALESCE(SUM(b.violationCountToday), 0) FROM IpBlacklist b")
    long sumTotalViolationsToday();

    @Query("SELECT b FROM IpBlacklist b WHERE " +
           "(:status IS NULL OR b.banStatus = :status) AND " +
           "(:search IS NULL OR b.ipAddress LIKE %:search% OR b.reason LIKE %:search%)")
    Page<IpBlacklist> findByFilters(
            @Param("status") BanStatus status,
            @Param("search") String search,
            Pageable pageable
    );

    long countByBanStatus(BanStatus banStatus);

    @Query("SELECT COUNT(b) FROM IpBlacklist b WHERE b.violationCountToday > 0")
    long countViolationsToday();

    @Modifying
    @Query("UPDATE IpBlacklist b SET b.violationCountToday = 0")
    void resetDailyViolationCounts();

    @Query("SELECT b FROM IpBlacklist b WHERE b.banStatus = 'temp_banned' AND b.bannedUntil IS NOT NULL AND b.bannedUntil < :now")
    List<IpBlacklist> findExpiredTempBans(@Param("now") LocalDateTime now);
}

