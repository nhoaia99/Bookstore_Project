package be.web_ban_sach.repository;

import be.web_ban_sach.entity.Book;
import be.web_ban_sach.entity.enums.BookStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface BookRepository extends JpaRepository<Book, Long>, JpaSpecificationExecutor<Book> {

    Optional<Book> findBySlug(String slug);

    boolean existsBySlug(String slug);

    boolean existsByIsbn(String isbn);

    boolean existsBySku(String sku);

    Optional<Book> findBySku(String sku);

    /**
     * Tăng số lượt xem của sách khi có người dùng truy cập trang chi tiết.
     */
    @Modifying
    @Query("UPDATE Book b SET b.viewCount = b.viewCount + 1 WHERE b.id = :bookId")
    void incrementViewCount(@Param("bookId") Long bookId);

    /**
     * Top 5 sách bán chạy nhất toàn hệ thống.
     */
    List<Book> findTop5ByStatusOrderBySoldCountDesc(BookStatus status);

    /**
     * Top 5 sách sắp hết hàng (tồn kho <= threshold).
     */
    List<Book> findTop5ByStockQuantityLessThanEqualAndStatusOrderByStockQuantityAsc(Integer threshold, BookStatus status);
}
