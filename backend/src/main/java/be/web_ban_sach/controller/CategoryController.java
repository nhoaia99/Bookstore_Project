package be.web_ban_sach.controller;

import be.web_ban_sach.dto.response.ApiResponse;
import be.web_ban_sach.dto.response.CategorySummaryResponse;
import be.web_ban_sach.dto.response.CategoryTreeResponse;
import be.web_ban_sach.entity.Category;
import be.web_ban_sach.entity.enums.ActivityRole;
import be.web_ban_sach.exception.BadRequestException;
import be.web_ban_sach.exception.ResourceNotFoundException;
import be.web_ban_sach.repository.CategoryRepository;
import be.web_ban_sach.security.CustomUserDetails;
import be.web_ban_sach.security.SecurityGatekeeperFilter;
import be.web_ban_sach.service.CategoryService;
import be.web_ban_sach.service.UserTrackingService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.*;

/**
 * Controller phục vụ dữ liệu danh mục sách công khai cho Khách hàng và quản trị Danh mục cho Admin.
 */
@RestController
@RequestMapping({"/api/categories", "/api/v1/categories", "/api/admin/categories", "/api/v1/admin/categories"})
@RequiredArgsConstructor
public class CategoryController {

    private final CategoryService categoryService;
    private final CategoryRepository categoryRepository;
    private final UserTrackingService userTrackingService;
    private final SecurityGatekeeperFilter securityGatekeeperFilter;

    /**
     * API 1. Lấy toàn bộ danh mục dạng cây lồng nhau (Parent - Children) phục vụ Menu đa cấp.
     * GET /api/categories/tree
     */
    @GetMapping("/tree")
    @Transactional(readOnly = true)
    public ResponseEntity<ApiResponse<List<CategoryTreeResponse>>> getCategoryTree(
            @RequestParam(defaultValue = "false") boolean includeInactive) {
        if (!includeInactive) {
            List<CategoryTreeResponse> tree = categoryService.getCategoryTree();
            return ResponseEntity.ok(ApiResponse.success("Lấy cây danh mục đa cấp thành công!", tree));
        }

        List<Category> allCategories = categoryRepository.findAllByOrderByDisplayOrderAsc();
        Map<Long, CategoryTreeResponse> nodeMap = new LinkedHashMap<>();
        for (Category cat : allCategories) {
            nodeMap.put(cat.getId(), CategoryTreeResponse.builder()
                    .id(cat.getId())
                    .parentId(cat.getParent() != null ? cat.getParent().getId() : null)
                    .name(cat.getName())
                    .slug(cat.getSlug())
                    .description(cat.getDescription())
                    .displayOrder(cat.getDisplayOrder())
                    .isActive(cat.getIsActive())
                    .children(new ArrayList<>())
                    .build());
        }
        List<CategoryTreeResponse> rootNodes = new ArrayList<>();
        for (Category cat : allCategories) {
            CategoryTreeResponse currentNode = nodeMap.get(cat.getId());
            if (cat.getParent() == null) {
                rootNodes.add(currentNode);
            } else {
                CategoryTreeResponse parentNode = nodeMap.get(cat.getParent().getId());
                if (parentNode != null) {
                    parentNode.getChildren().add(currentNode);
                } else {
                    rootNodes.add(currentNode);
                }
            }
        }
        return ResponseEntity.ok(ApiResponse.success("Lấy cây danh mục quản trị thành công!", rootNodes));
    }

    /**
     * Lấy danh sách phẳng tất cả danh mục đang hoạt động.
     * GET /api/categories
     */
    @GetMapping
    public ResponseEntity<ApiResponse<List<CategorySummaryResponse>>> getAllCategories() {
        List<CategorySummaryResponse> list = categoryService.getAllActiveCategories();
        return ResponseEntity.ok(ApiResponse.success("Lấy danh sách danh mục thành công!", list));
    }

    /**
     * Lấy thông tin một danh mục theo slug.
     * GET /api/categories/{slug}
     */
    @GetMapping("/{slug}")
    public ResponseEntity<ApiResponse<CategorySummaryResponse>> getCategoryBySlug(
            @PathVariable String slug,
            HttpServletRequest servletRequest,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        CategorySummaryResponse response = categoryService.getCategoryBySlug(slug);
        if (response != null && response.getId() != null) {
            try {
                String clientIp = securityGatekeeperFilter.resolveClientIp(servletRequest);
                String userAgent = servletRequest.getHeader("User-Agent");
                String sessionId = servletRequest.getHeader("X-Session-Id");
                Long userId = userDetails != null ? userDetails.getId() : null;
                ActivityRole role = (userId != null) ? ActivityRole.customer : ActivityRole.guest;

                userTrackingService.logActivityAsync(
                        userId, sessionId, clientIp, userAgent, role, "VIEW_CATEGORY", response.getId(),
                        Map.of("categoryId", response.getId(), "name", response.getName() != null ? response.getName() : "", "slug", response.getSlug())
                );
            } catch (Exception ignored) {}
        }
        return ResponseEntity.ok(ApiResponse.success("Lấy chi tiết danh mục thành công!", response));
    }

    /**
     * Thêm mới danh mục (Gốc hoặc Con).
     * POST /api/admin/categories
     */
    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
    @Transactional
    public ResponseEntity<ApiResponse<CategoryTreeResponse>> createCategory(@RequestBody Map<String, Object> body) {
        String name = body.get("name") != null ? body.get("name").toString().trim() : "";
        String slug = body.get("slug") != null ? body.get("slug").toString().trim().replaceAll("^/+", "") : "";
        String description = body.get("description") != null ? body.get("description").toString().trim() : "";
        Integer displayOrder = body.get("displayOrder") != null ? Integer.valueOf(body.get("displayOrder").toString()) : 1;
        Boolean isActive = body.get("isActive") != null ? Boolean.valueOf(body.get("isActive").toString()) : true;

        if (name.isEmpty() || slug.isEmpty()) {
            throw new BadRequestException("Tên danh mục và Slug không được để trống!");
        }
        if (categoryRepository.existsBySlug(slug)) {
            throw new BadRequestException("Slug danh mục '" + slug + "' đã tồn tại!");
        }

        Category parent = null;
        if (body.get("parentId") != null && !body.get("parentId").toString().isBlank()) {
            Long parentId = Long.valueOf(body.get("parentId").toString());
            parent = categoryRepository.findById(parentId)
                    .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy danh mục cha với ID: " + parentId));
        }

        Category category = Category.builder()
                .name(name)
                .slug(slug)
                .description(description)
                .displayOrder(displayOrder)
                .isActive(isActive)
                .parent(parent)
                .build();

        Category saved = categoryRepository.save(category);
        CategoryTreeResponse resp = CategoryTreeResponse.builder()
                .id(saved.getId())
                .parentId(saved.getParent() != null ? saved.getParent().getId() : null)
                .name(saved.getName())
                .slug(saved.getSlug())
                .description(saved.getDescription())
                .displayOrder(saved.getDisplayOrder())
                .isActive(saved.getIsActive())
                .children(new ArrayList<>())
                .build();

        return ResponseEntity.ok(ApiResponse.success("Thêm mới danh mục thành công!", resp));
    }

    /**
     * Cập nhật thông tin danh mục.
     * PUT /api/admin/categories/{id}
     */
    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
    @Transactional
    public ResponseEntity<ApiResponse<CategoryTreeResponse>> updateCategory(
            @PathVariable Long id,
            @RequestBody Map<String, Object> body) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy danh mục với ID: " + id));

        if (body.get("name") != null) {
            category.setName(body.get("name").toString().trim());
        }
        if (body.get("slug") != null) {
            String newSlug = body.get("slug").toString().trim().replaceAll("^/+", "");
            if (!newSlug.equals(category.getSlug()) && categoryRepository.existsBySlug(newSlug)) {
                throw new BadRequestException("Slug danh mục '" + newSlug + "' đã tồn tại!");
            }
            category.setSlug(newSlug);
        }
        if (body.get("description") != null) {
            category.setDescription(body.get("description").toString().trim());
        }
        if (body.get("displayOrder") != null) {
            category.setDisplayOrder(Integer.valueOf(body.get("displayOrder").toString()));
        }
        if (body.get("isActive") != null) {
            category.setIsActive(Boolean.valueOf(body.get("isActive").toString()));
        }
        if (body.containsKey("parentId")) {
            Object parentIdObj = body.get("parentId");
            if (parentIdObj == null || parentIdObj.toString().isBlank()) {
                category.setParent(null);
            } else {
                Long parentId = Long.valueOf(parentIdObj.toString());
                Category parent = categoryRepository.findById(parentId)
                        .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy danh mục cha với ID: " + parentId));
                category.setParent(parent);
            }
        }

        Category saved = categoryRepository.save(category);
        CategoryTreeResponse resp = CategoryTreeResponse.builder()
                .id(saved.getId())
                .parentId(saved.getParent() != null ? saved.getParent().getId() : null)
                .name(saved.getName())
                .slug(saved.getSlug())
                .description(saved.getDescription())
                .displayOrder(saved.getDisplayOrder())
                .isActive(saved.getIsActive())
                .children(new ArrayList<>())
                .build();

        return ResponseEntity.ok(ApiResponse.success("Cập nhật danh mục thành công!", resp));
    }

    /**
     * Ẩn / Hiện danh mục.
     * PATCH /api/admin/categories/{id}/status
     */
    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
    @Transactional
    public ResponseEntity<ApiResponse<CategoryTreeResponse>> toggleCategoryStatus(@PathVariable Long id) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy danh mục với ID: " + id));
        boolean nextStatus = !Boolean.TRUE.equals(category.getIsActive());
        category.setIsActive(nextStatus);
        if (category.getSubCategories() != null) {
            for (Category child : category.getSubCategories()) {
                child.setIsActive(nextStatus);
            }
        }
        Category saved = categoryRepository.save(category);
        CategoryTreeResponse resp = CategoryTreeResponse.builder()
                .id(saved.getId())
                .parentId(saved.getParent() != null ? saved.getParent().getId() : null)
                .name(saved.getName())
                .slug(saved.getSlug())
                .description(saved.getDescription())
                .displayOrder(saved.getDisplayOrder())
                .isActive(saved.getIsActive())
                .build();
        return ResponseEntity.ok(ApiResponse.success("Đã cập nhật trạng thái hiển thị danh mục!", resp));
    }

    /**
     * Xóa danh mục.
     * DELETE /api/admin/categories/{id}
     */
    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public ResponseEntity<ApiResponse<Void>> deleteCategory(@PathVariable Long id) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy danh mục với ID: " + id));
        if (category.getSubCategories() != null && !category.getSubCategories().isEmpty()) {
            throw new BadRequestException("Không thể xóa danh mục đang có danh mục con. Vui lòng xóa danh mục con trước!");
        }
        categoryRepository.delete(category);
        return ResponseEntity.ok(ApiResponse.successMessage("Đã xóa danh mục thành công!"));
    }
}
