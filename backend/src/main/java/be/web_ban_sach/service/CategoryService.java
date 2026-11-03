package be.web_ban_sach.service;

import be.web_ban_sach.dto.response.CategorySummaryResponse;
import be.web_ban_sach.dto.response.CategoryTreeResponse;

import java.util.List;
import java.util.Set;

/**
 * Interface nghiệp vụ quản lý danh mục sách.
 */
public interface CategoryService {

    /**
     * Lấy toàn bộ cây danh mục đa cấp (Parent - Children) phục vụ Menu đa cấp.
     */
    List<CategoryTreeResponse> getCategoryTree();

    /**
     * Lấy danh sách phẳng tất cả các danh mục đang hoạt động.
     */
    List<CategorySummaryResponse> getAllActiveCategories();

    /**
     * Lấy thông tin danh mục theo slug.
     */
    CategorySummaryResponse getCategoryBySlug(String slug);

    /**
     * Lấy ID của danh mục này và toàn bộ các ID của các danh mục con cháu (Descendants).
     * Phục vụ truy vấn tìm sách bao gồm cả danh mục con.
     */
    Set<Long> getAllDescendantCategoryIds(Long categoryId);

    /**
     * Lấy ID của danh mục này và các danh mục con cháu theo slug.
     */
    Set<Long> getAllDescendantCategoryIdsBySlug(String slug);
}
