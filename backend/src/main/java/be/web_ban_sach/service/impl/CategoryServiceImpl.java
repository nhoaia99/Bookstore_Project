package be.web_ban_sach.service.impl;

import be.web_ban_sach.dto.response.CategorySummaryResponse;
import be.web_ban_sach.dto.response.CategoryTreeResponse;
import be.web_ban_sach.entity.Category;
import be.web_ban_sach.exception.ResourceNotFoundException;
import be.web_ban_sach.repository.CategoryRepository;
import be.web_ban_sach.service.CategoryService;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

/**
 * Cài đặt nghiệp vụ quản lý danh mục và cấu trúc cây danh mục Menu.
 */
@Service
@RequiredArgsConstructor
public class CategoryServiceImpl implements CategoryService {

    private static final Logger log = LoggerFactory.getLogger(CategoryServiceImpl.class);

    private final CategoryRepository categoryRepository;

    @Override
    @Transactional(readOnly = true)
    public List<CategoryTreeResponse> getCategoryTree() {
        // Lấy toàn bộ danh mục đang hoạt động sắp xếp theo thứ tự hiển thị
        List<Category> allCategories = categoryRepository.findByIsActiveTrueOrderByDisplayOrderAsc();

        // Map để tra cứu nhanh từng node theo ID
        Map<Long, CategoryTreeResponse> nodeMap = new LinkedHashMap<>();
        for (Category cat : allCategories) {
            CategoryTreeResponse node = CategoryTreeResponse.builder()
                    .id(cat.getId())
                    .parentId(cat.getParent() != null ? cat.getParent().getId() : null)
                    .name(cat.getName())
                    .slug(cat.getSlug())
                    .description(cat.getDescription())
                    .displayOrder(cat.getDisplayOrder())
                    .isActive(cat.getIsActive())
                    .children(new ArrayList<>())
                    .build();
            nodeMap.put(cat.getId(), node);
        }

        List<CategoryTreeResponse> rootNodes = new ArrayList<>();

        // Ráp nối các node con vào node cha tương ứng
        for (Category cat : allCategories) {
            CategoryTreeResponse currentNode = nodeMap.get(cat.getId());
            if (cat.getParent() == null) {
                // Danh mục gốc (Cấp 1)
                rootNodes.add(currentNode);
            } else {
                // Danh mục con: thêm vào danh sách children của node cha
                CategoryTreeResponse parentNode = nodeMap.get(cat.getParent().getId());
                if (parentNode != null) {
                    parentNode.getChildren().add(currentNode);
                } else {
                    // Nếu cha bị inactive thì đưa tạm lên root để không bị mất dữ liệu hiển thị
                    rootNodes.add(currentNode);
                }
            }
        }

        log.debug("Đã xây dựng thành công cây danh mục với [{}] danh mục gốc", rootNodes.size());
        return rootNodes;
    }

    @Override
    @Transactional(readOnly = true)
    public List<CategorySummaryResponse> getAllActiveCategories() {
        return categoryRepository.findByIsActiveTrueOrderByDisplayOrderAsc().stream()
                .map(CategorySummaryResponse::fromEntity)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public CategorySummaryResponse getCategoryBySlug(String slug) {
        Category category = categoryRepository.findBySlug(slug)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy danh mục với đường dẫn: " + slug));
        return CategorySummaryResponse.fromEntity(category);
    }

    @Override
    @Transactional(readOnly = true)
    public Set<Long> getAllDescendantCategoryIds(Long categoryId) {
        Set<Long> resultIds = new HashSet<>();
        if (categoryId == null) {
            return resultIds;
        }

        resultIds.add(categoryId);
        collectChildCategoryIds(categoryId, resultIds);
        return resultIds;
    }

    @Override
    @Transactional(readOnly = true)
    public Set<Long> getAllDescendantCategoryIdsBySlug(String slug) {
        if (slug == null || slug.isBlank()) {
            return Collections.emptySet();
        }

        Category category = categoryRepository.findBySlug(slug)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy danh mục với đường dẫn: " + slug));

        return getAllDescendantCategoryIds(category.getId());
    }

    /**
     * Thu thập đệ quy toàn bộ ID của các danh mục con cháu.
     */
    private void collectChildCategoryIds(Long parentId, Set<Long> resultIds) {
        List<Category> children = categoryRepository.findActiveChildrenByParentId(parentId);
        for (Category child : children) {
            if (resultIds.add(child.getId())) {
                collectChildCategoryIds(child.getId(), resultIds);
            }
        }
    }
}
