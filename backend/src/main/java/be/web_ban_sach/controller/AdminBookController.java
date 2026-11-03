package be.web_ban_sach.controller;

import be.web_ban_sach.dto.request.BookCreateRequest;
import be.web_ban_sach.dto.request.BookFilterRequest;
import be.web_ban_sach.dto.request.BookUpdateRequest;
import be.web_ban_sach.dto.response.ApiResponse;
import be.web_ban_sach.dto.response.BookDetailResponse;
import be.web_ban_sach.dto.response.BookSummaryResponse;
import be.web_ban_sach.dto.response.PageResponse;
import be.web_ban_sach.entity.enums.ActivityRole;
import be.web_ban_sach.security.CustomUserDetails;
import be.web_ban_sach.service.BookService;
import be.web_ban_sach.service.UserTrackingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

/**
 * Controller Quản trị Sách dành cho Admin và Nhân viên (Staff).
 * Xử lý thêm mới, chỉnh sửa, đồng bộ các bảng liên kết book_authors, book_categories và book_images.
 */
@RestController
@RequestMapping({"/api/admin/books", "/api/v1/admin/books"})
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
public class AdminBookController {

    private final BookService bookService;
    private final UserTrackingService userTrackingService;

    /**
     * API Lấy danh sách sách có phân trang và tìm kiếm cho Quản trị viên.
     * GET /api/admin/books
     */
    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<BookSummaryResponse>>> getBooks(
            @ModelAttribute BookFilterRequest filterRequest) {
        PageResponse<BookSummaryResponse> response = bookService.getBooks(filterRequest);
        return ResponseEntity.ok(ApiResponse.success("Lấy danh sách sách quản trị thành công!", response));
    }

    /**
     * API 4.1. Thêm mới sách (Lưu đồng thời vào books, book_authors, book_categories, book_images).
     * POST /api/admin/books
     */
    @PostMapping
    public ResponseEntity<ApiResponse<BookDetailResponse>> createBook(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @Valid @RequestBody BookCreateRequest request) {
        BookDetailResponse response = bookService.createBook(request);
        ActivityRole role = (currentUser != null && currentUser.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN")))
                ? ActivityRole.admin : ActivityRole.staff;
        Long userId = currentUser != null ? currentUser.getId() : null;
        userTrackingService.logActivityAsync(
                userId, null, "127.0.0.1", "Admin Panel", role,
                "CREATE_BOOK", response.getId(),
                java.util.Map.of("title", response.getTitle() != null ? response.getTitle() : "",
                                 "sku", response.getSku() != null ? response.getSku() : "",
                                 "salePrice", response.getSalePrice() != null ? response.getSalePrice() : 0)
        );
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.success("Thêm mới sách và lưu bảng liên kết thành công!", response));
    }

    /**
     * API 4.2. Cập nhật thông tin sách hiện có và làm mới các bảng liên kết.
     * PUT /api/admin/books/{id}
     */
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<BookDetailResponse>> updateBook(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable Long id,
            @Valid @RequestBody BookUpdateRequest request) {
        BookDetailResponse response = bookService.updateBook(id, request);
        ActivityRole role = (currentUser != null && currentUser.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN")))
                ? ActivityRole.admin : ActivityRole.staff;
        Long userId = currentUser != null ? currentUser.getId() : null;
        userTrackingService.logActivityAsync(
                userId, null, "127.0.0.1", "Admin Panel", role,
                "UPDATE_BOOK", id,
                java.util.Map.of("title", response.getTitle() != null ? response.getTitle() : "",
                                 "sku", response.getSku() != null ? response.getSku() : "",
                                 "status", response.getStatus() != null ? response.getStatus() : "")
        );
        return ResponseEntity.ok(ApiResponse.success("Cập nhật sách và bảng liên kết thành công!", response));
    }

    /**
     * API Lấy chi tiết sách theo ID phục vụ form sửa của Quản trị viên.
     * GET /api/admin/books/{id}
     */
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<BookDetailResponse>> getBookById(@PathVariable Long id) {
        BookDetailResponse response = bookService.getBookById(id);
        return ResponseEntity.ok(ApiResponse.success("Lấy thông tin sách thành công!", response));
    }

    /**
     * API Xóa / Ẩn sách khỏi hệ thống.
     * DELETE /api/admin/books/{id}
     */
    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Void>> deleteBook(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable Long id) {
        bookService.deleteBook(id);
        Long userId = currentUser != null ? currentUser.getId() : null;
        userTrackingService.logActivityAsync(
                userId, null, "127.0.0.1", "Admin Panel", ActivityRole.admin,
                "DELETE_BOOK", id,
                java.util.Map.of("bookId", id, "action", "Ẩn/Xóa sách khỏi hệ thống")
        );
        return ResponseEntity.ok(ApiResponse.successMessage("Đã ẩn sách thành công!"));
    }

    /**
     * API Nhập thêm tồn kho nhanh cho sách từ Dashboard hoặc trang Quản lý sách.
     * PATCH /api/admin/books/{id}/stock
     */
    @PatchMapping("/{id}/stock")
    public ResponseEntity<ApiResponse<BookDetailResponse>> updateBookStock(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable Long id,
            @RequestBody java.util.Map<String, Integer> body) {
        Integer addedQuantity = body.get("addedQuantity");
        Integer stockQuantity = body.get("stockQuantity");
        BookDetailResponse response = bookService.updateBookStock(id, addedQuantity, stockQuantity);
        ActivityRole role = (currentUser != null && currentUser.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN")))
                ? ActivityRole.admin : ActivityRole.staff;
        Long userId = currentUser != null ? currentUser.getId() : null;
        userTrackingService.logActivityAsync(
                userId, null, "127.0.0.1", "Admin Panel", role,
                "UPDATE_BOOK_STOCK", id,
                java.util.Map.of("addedQuantity", addedQuantity != null ? addedQuantity : 0,
                                 "newStock", response.getStockQuantity() != null ? response.getStockQuantity() : 0)
        );
        return ResponseEntity.ok(ApiResponse.success("Cập nhật tồn kho sách thành công!", response));
    }

    /**
     * API Thay đổi nhanh trạng thái hiển thị của sách (published, hidden, draft).
     * PATCH /api/admin/books/{id}/status
     */
    @PatchMapping("/{id}/status")
    public ResponseEntity<ApiResponse<BookDetailResponse>> updateBookStatus(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable Long id,
            @RequestBody java.util.Map<String, String> body) {
        String statusStr = body.get("status");
        BookDetailResponse response = bookService.updateBookStatus(id, statusStr);
        ActivityRole role = (currentUser != null && currentUser.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN")))
                ? ActivityRole.admin : ActivityRole.staff;
        Long userId = currentUser != null ? currentUser.getId() : null;

        String actionType = "hidden".equalsIgnoreCase(statusStr) ? "HIDE_BOOK" : "RESTORE_BOOK";
        String actionDesc = "hidden".equalsIgnoreCase(statusStr) ? "Ẩn sách khỏi website" : "Hiển thị lại sách lên website";

        userTrackingService.logActivityAsync(
                userId, null, "127.0.0.1", "Admin Panel", role,
                actionType, id,
                java.util.Map.of("title", response.getTitle() != null ? response.getTitle() : "",
                                 "sku", response.getSku() != null ? response.getSku() : "",
                                 "status", response.getStatus() != null ? response.getStatus() : statusStr,
                                 "action", actionDesc)
        );
        return ResponseEntity.ok(ApiResponse.success(actionDesc + " thành công!", response));
    }
}
