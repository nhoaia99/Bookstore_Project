package be.web_ban_sach.repository;

import be.web_ban_sach.entity.BookImage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface BookImageRepository extends JpaRepository<BookImage, Long> {

    List<BookImage> findByBookIdOrderByIsPrimaryDescSortOrderAsc(Long bookId);

    void deleteByBookId(Long bookId);
}
