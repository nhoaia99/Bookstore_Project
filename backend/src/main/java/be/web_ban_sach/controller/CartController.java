package be.web_ban_sach.controller;

import be.web_ban_sach.dto.response.ApiResponse;
import be.web_ban_sach.entity.Book;
import be.web_ban_sach.entity.BookImage;
import be.web_ban_sach.entity.Cart;
import be.web_ban_sach.entity.CartItem;
import be.web_ban_sach.entity.User;
import be.web_ban_sach.entity.enums.ActivityRole;
import be.web_ban_sach.exception.BadRequestException;
import be.web_ban_sach.exception.ResourceNotFoundException;
import be.web_ban_sach.repository.BookRepository;
import be.web_ban_sach.repository.CartRepository;
import be.web_ban_sach.repository.UserRepository;
import be.web_ban_sach.security.CustomUserDetails;
import be.web_ban_sach.service.UserTrackingService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.*;

/**
 * Controller quản lý giỏ hàng gắn với tài khoản người dùng đã đăng nhập (bảng carts & cart_items).
 */
@RestController
@RequestMapping({"/api/cart", "/api/v1/cart"})
@RequiredArgsConstructor
@PreAuthorize("isAuthenticated()")
public class CartController {

    private final CartRepository cartRepository;
    private final BookRepository bookRepository;
    private final UserRepository userRepository;
    private final UserTrackingService userTrackingService;

    @GetMapping
    @Transactional
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> getMyCart(
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        Cart cart = getOrCreateCart(userDetails.getId());
        return ResponseEntity.ok(ApiResponse.success("Lấy giỏ hàng thành công!", mapCartItems(cart)));
    }

    @PostMapping("/items")
    @Transactional
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> addItemToCart(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestBody Map<String, Object> body) {
        if (body.get("bookId") == null) {
            throw new BadRequestException("Thiếu bookId!");
        }
        Long bookId = Long.valueOf(body.get("bookId").toString());
        int addQty = body.get("quantity") != null ? Integer.parseInt(body.get("quantity").toString()) : 1;
        if (addQty <= 0) addQty = 1;

        Book book = bookRepository.findById(bookId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sách với ID: " + bookId));

        if (book.getStockQuantity() == null || book.getStockQuantity() <= 0) {
            throw new BadRequestException("Sách '" + book.getTitle() + "' hiện đang hết hàng!");
        }

        Cart cart = getOrCreateCart(userDetails.getId());
        Optional<CartItem> existingOpt = cart.getItems().stream()
                .filter(ci -> ci.getBook() != null && ci.getBook().getId().equals(bookId))
                .findFirst();

        if (existingOpt.isPresent()) {
            CartItem existing = existingOpt.get();
            int nextQty = existing.getQuantity() + addQty;
            if (nextQty > book.getStockQuantity()) {
                nextQty = book.getStockQuantity();
            }
            existing.setQuantity(nextQty);
        } else {
            int finalQty = Math.min(addQty, book.getStockQuantity());
            CartItem newItem = CartItem.builder()
                    .cart(cart)
                    .book(book)
                    .quantity(finalQty)
                    .build();
            cart.getItems().add(newItem);
        }

        Cart saved = cartRepository.save(cart);
        userTrackingService.logActivityAsync(
                userDetails.getId(), null, null, null, ActivityRole.customer,
                "ADD_TO_CART", bookId,
                Map.of("bookId", bookId, "quantity", addQty, "title", book.getTitle() != null ? book.getTitle() : "")
        );
        return ResponseEntity.ok(ApiResponse.success("Đã thêm sách vào giỏ hàng!", mapCartItems(saved)));
    }

    @PutMapping("/items/{bookId}")
    @Transactional
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> updateCartItemQuantity(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @PathVariable Long bookId,
            @RequestBody Map<String, Object> body) {
        int newQty = body.get("quantity") != null ? Integer.parseInt(body.get("quantity").toString()) : 1;
        Cart cart = getOrCreateCart(userDetails.getId());

        if (newQty <= 0) {
            cart.getItems().removeIf(ci -> ci.getBook() != null && ci.getBook().getId().equals(bookId));
        } else {
            Book book = bookRepository.findById(bookId)
                    .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sách với ID: " + bookId));
            int maxStock = book.getStockQuantity() != null ? book.getStockQuantity() : 0;
            if (maxStock <= 0) {
                cart.getItems().removeIf(ci -> ci.getBook() != null && ci.getBook().getId().equals(bookId));
                cartRepository.save(cart);
                throw new BadRequestException("Sách '" + book.getTitle() + "' đã hết hàng!");
            }
            int clampedQty = Math.min(newQty, maxStock);
            cart.getItems().stream()
                    .filter(ci -> ci.getBook() != null && ci.getBook().getId().equals(bookId))
                    .findFirst()
                    .ifPresent(ci -> ci.setQuantity(clampedQty));
        }

        Cart saved = cartRepository.save(cart);
        return ResponseEntity.ok(ApiResponse.success("Cập nhật số lượng thành công!", mapCartItems(saved)));
    }

    @DeleteMapping("/items/{bookId}")
    @Transactional
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> removeCartItem(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @PathVariable Long bookId) {
        Cart cart = getOrCreateCart(userDetails.getId());
        cart.getItems().removeIf(ci -> ci.getBook() != null && ci.getBook().getId().equals(bookId));
        Cart saved = cartRepository.save(cart);
        userTrackingService.logActivityAsync(
                userDetails.getId(), null, null, null, ActivityRole.customer,
                "REMOVE_FROM_CART", bookId,
                Map.of("bookId", bookId)
        );
        return ResponseEntity.ok(ApiResponse.success("Đã xóa sản phẩm khỏi giỏ hàng!", mapCartItems(saved)));
    }

    @DeleteMapping
    @Transactional
    public ResponseEntity<ApiResponse<Void>> clearCart(
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        Cart cart = getOrCreateCart(userDetails.getId());
        cart.getItems().clear();
        cartRepository.save(cart);
        userTrackingService.logActivityAsync(
                userDetails.getId(), null, null, null, ActivityRole.customer,
                "CLEAR_CART", null,
                Map.of("action", "Làm trống giỏ hàng")
        );
        return ResponseEntity.ok(ApiResponse.successMessage("Đã làm trống giỏ hàng!"));
    }

    private Cart getOrCreateCart(Long userId) {
        return cartRepository.findByUserId(userId).orElseGet(() -> {
            User user = userRepository.findById(userId)
                    .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng với ID: " + userId));
            Cart newCart = Cart.builder()
                    .user(user)
                    .items(new ArrayList<>())
                    .build();
            return cartRepository.save(newCart);
        });
    }

    private List<Map<String, Object>> mapCartItems(Cart cart) {
        if (cart.getItems() == null) return Collections.emptyList();
        List<Map<String, Object>> list = new ArrayList<>();
        for (CartItem ci : cart.getItems()) {
            Book b = ci.getBook();
            if (b == null) continue;
            String thumb = null;
            if (b.getImages() != null && !b.getImages().isEmpty()) {
                thumb = b.getImages().stream()
                        .filter(img -> Boolean.TRUE.equals(img.getIsPrimary()))
                        .findFirst()
                        .map(BookImage::getImageUrl)
                        .orElseGet(() -> b.getImages().get(0).getImageUrl());
            }
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("id", b.getId());
            item.put("cartItemId", ci.getId());
            item.put("bookId", b.getId());
            item.put("title", b.getTitle());
            item.put("slug", b.getSlug());
            item.put("sku", b.getSku() != null ? b.getSku() : "BOK-" + b.getId());
            item.put("salePrice", b.getSalePrice());
            item.put("originalPrice", b.getOriginalPrice());
            item.put("stockQuantity", b.getStockQuantity() != null ? b.getStockQuantity() : 0);
            item.put("imageUrl", thumb != null ? thumb : "https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=400&q=80");
            item.put("quantity", ci.getQuantity());
            list.add(item);
        }
        return list;
    }
}

