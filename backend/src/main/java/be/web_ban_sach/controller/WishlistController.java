package be.web_ban_sach.controller;

import be.web_ban_sach.dto.response.ApiResponse;
import be.web_ban_sach.dto.response.BookDetailResponse;
import be.web_ban_sach.entity.Book;
import be.web_ban_sach.entity.User;
import be.web_ban_sach.entity.Wishlist;
import be.web_ban_sach.entity.WishlistId;
import be.web_ban_sach.entity.enums.ActivityRole;
import be.web_ban_sach.exception.ResourceNotFoundException;
import be.web_ban_sach.repository.BookRepository;
import be.web_ban_sach.repository.UserRepository;
import be.web_ban_sach.repository.WishlistRepository;
import be.web_ban_sach.security.CustomUserDetails;
import be.web_ban_sach.service.BookService;
import be.web_ban_sach.service.UserTrackingService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping({"/api/wishlists", "/api/v1/wishlists"})
@RequiredArgsConstructor
@PreAuthorize("isAuthenticated()")
public class WishlistController {

    private final WishlistRepository wishlistRepository;
    private final BookRepository bookRepository;
    private final UserRepository userRepository;
    private final BookService bookService;
    private final UserTrackingService userTrackingService;

    /**
     * Lấy danh sách sản phẩm yêu thích của người dùng.
     * GET /api/wishlists
     */
    @GetMapping
    public ResponseEntity<ApiResponse<List<BookDetailResponse>>> getMyWishlist(
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        Long userId = userDetails.getId();
        List<Wishlist> wishlists = wishlistRepository.findByUserIdWithBook(userId);
        List<BookDetailResponse> books = wishlists.stream()
                .map(w -> bookService.getBookById(w.getBook().getId()))
                .collect(Collectors.toList());
        return ResponseEntity.ok(ApiResponse.success("Lấy danh sách yêu thích thành công!", books));
    }

    /**
     * Bật/Tắt (Toggle) thêm hoặc xóa sách khỏi danh sách yêu thích.
     * POST /api/wishlists/{bookId}
     */
    @PostMapping("/{bookId}")
    @Transactional
    public ResponseEntity<ApiResponse<Map<String, Object>>> toggleWishlist(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @PathVariable Long bookId) {
        Long userId = userDetails.getId();
        Book book = bookRepository.findById(bookId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sách với ID: " + bookId));
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng với ID: " + userId));

        boolean exists = wishlistRepository.existsByUserIdAndBookId(userId, bookId);
        boolean inWishlist;

        if (exists) {
            wishlistRepository.deleteByUserIdAndBookId(userId, bookId);
            inWishlist = false;
        } else {
            Wishlist item = Wishlist.builder()
                    .id(new WishlistId(userId, bookId))
                    .user(user)
                    .book(book)
                    .build();
            wishlistRepository.save(item);
            inWishlist = true;
        }

        Map<String, Object> data = new HashMap<>();
        data.put("bookId", bookId);
        data.put("inWishlist", inWishlist);
        data.put("message", inWishlist ? "Đã thêm vào danh sách yêu thích!" : "Đã xóa khỏi danh sách yêu thích!");

        userTrackingService.logActivityAsync(
                userId, null, null, null, ActivityRole.customer,
                inWishlist ? "WISHLIST" : "REMOVE_WISHLIST", bookId,
                Map.of("bookId", bookId, "action", inWishlist ? "ADD" : "REMOVE", "title", book.getTitle() != null ? book.getTitle() : "")
        );

        return ResponseEntity.ok(ApiResponse.success(data.get("message").toString(), data));
    }

    /**
     * Xóa sách khỏi danh sách yêu thích.
     * DELETE /api/wishlists/{bookId}
     */
    @DeleteMapping("/{bookId}")
    @Transactional
    public ResponseEntity<ApiResponse<Void>> removeFromWishlist(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @PathVariable Long bookId) {
        Long userId = userDetails.getId();
        wishlistRepository.deleteByUserIdAndBookId(userId, bookId);
        userTrackingService.logActivityAsync(
                userId, null, null, null, ActivityRole.customer,
                "REMOVE_WISHLIST", bookId,
                Map.of("bookId", bookId, "action", "REMOVE")
        );
        return ResponseEntity.ok(ApiResponse.success("Đã xóa sách khỏi danh sách yêu thích!", null));
    }
}
