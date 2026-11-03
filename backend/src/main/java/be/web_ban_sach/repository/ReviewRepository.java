package be.web_ban_sach.repository;

import be.web_ban_sach.entity.Review;
import be.web_ban_sach.entity.enums.ReviewStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ReviewRepository extends JpaRepository<Review, Long>, JpaSpecificationExecutor<Review> {

    List<Review> findByBookIdAndStatus(Long bookId, ReviewStatus status);

    Page<Review> findByBookIdAndStatusOrderByCreatedAtDesc(Long bookId, ReviewStatus status, Pageable pageable);

    Optional<Review> findByBookIdAndUserId(Long bookId, Long userId);

    boolean existsByBookIdAndUserId(Long bookId, Long userId);

    /**
     * Tính điểm đánh giá trung bình và tổng số lượng đánh giá đã duyệt của sách.
     */
    @Query("SELECT COALESCE(AVG(r.rating), 0.0), COUNT(r.id) FROM Review r WHERE r.book.id = :bookId AND r.status = :status")
    List<Object[]> getRatingSummaryByBookIdAndStatus(@Param("bookId") Long bookId, @Param("status") ReviewStatus status);

    /**
     * Thống kê số lượng đánh giá theo từng mức sao (1 đến 5 sao).
     */
    @Query("SELECT r.rating, COUNT(r.id) FROM Review r WHERE r.book.id = :bookId AND r.status = :status GROUP BY r.rating")
    List<Object[]> getRatingCountsByStar(@Param("bookId") Long bookId, @Param("status") ReviewStatus status);
}
