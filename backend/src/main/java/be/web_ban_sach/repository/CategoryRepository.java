package be.web_ban_sach.repository;

import be.web_ban_sach.entity.Category;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CategoryRepository extends JpaRepository<Category, Long> {

    Optional<Category> findBySlug(String slug);

    boolean existsBySlug(String slug);

    /**
     * Lấy tất cả danh mục đang hoạt động, sắp xếp theo thứ tự hiển thị.
     */
    List<Category> findByIsActiveTrueOrderByDisplayOrderAsc();

    /**
     * Lấy tất cả danh mục (cả ẩn và hiện) cho trang Quản trị, sắp xếp theo thứ tự hiển thị.
     */
    List<Category> findAllByOrderByDisplayOrderAsc();

    /**
     * Lấy các danh mục gốc (parent_id IS NULL) đang hoạt động.
     */
    List<Category> findByParentIsNullAndIsActiveTrueOrderByDisplayOrderAsc();

    /**
     * Lấy danh sách danh mục con trực tiếp theo ID cha.
     */
    @Query("SELECT c FROM Category c WHERE c.parent.id = :parentId AND c.isActive = true ORDER BY c.displayOrder ASC")
    List<Category> findActiveChildrenByParentId(@Param("parentId") Long parentId);
}
