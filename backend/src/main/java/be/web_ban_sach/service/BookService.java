package be.web_ban_sach.service;

import be.web_ban_sach.dto.request.BookCreateRequest;
import be.web_ban_sach.dto.request.BookFilterRequest;
import be.web_ban_sach.dto.request.BookUpdateRequest;
import be.web_ban_sach.dto.response.BookDetailResponse;
import be.web_ban_sach.dto.response.BookSummaryResponse;
import be.web_ban_sach.dto.response.PageResponse;

import java.util.List;

/**
 * Interface nghiệp vụ quản lý sách, bộ lọc tìm kiếm và cập nhật dữ liệu liên kết.
 */
public interface BookService {

    /**
     * Tìm kiếm và lọc sách đa năng có phân trang cho trang Listing người dùng.
     */
    PageResponse<BookSummaryResponse> getBooks(BookFilterRequest filterRequest);

    /**
     * Lấy chi tiết sách theo đường dẫn URL Slug và tăng lượt xem.
     */
    BookDetailResponse getBookBySlug(String slug);

    /**
     * Lấy chi tiết sách theo ID (Dành cho trang Quản trị).
     */
    BookDetailResponse getBookById(Long id);

    /**
     * Tạo mới sách kèm đồng bộ bảng liên kết book_authors, book_categories và book_images.
     */
    BookDetailResponse createBook(BookCreateRequest request);

    /**
     * Cập nhật sách và đồng bộ lại các bảng liên kết.
     */
    BookDetailResponse updateBook(Long id, BookUpdateRequest request);

    /**
     * Xóa sách (chuyển trạng thái sang hidden hoặc xóa vật lý).
     */
    void deleteBook(Long id);

    /**
     * Cập nhật nhanh số lượng tồn kho của sách.
     */
    BookDetailResponse updateBookStock(Long id, Integer addedQuantity, Integer stockQuantity);

    /**
     * Thay đổi trạng thái hiển thị của sách (published, hidden, draft).
     */
    BookDetailResponse updateBookStatus(Long id, String status);

    /**
     * Lấy tóm tắt các sách đang mở bán theo danh sách ID, giữ nguyên thứ tự ID truyền vào
     * (dùng cho các khối gợi ý sách đã được xếp hạng sẵn).
     */
    List<BookSummaryResponse> getPublishedSummariesByIds(List<Long> ids);
}
