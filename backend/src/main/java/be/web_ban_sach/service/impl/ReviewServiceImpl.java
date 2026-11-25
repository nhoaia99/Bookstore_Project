package be.web_ban_sach.service.impl;

import be.web_ban_sach.dto.request.AdminReviewFilterRequest;
import be.web_ban_sach.dto.request.CreateReviewRequest;
import be.web_ban_sach.dto.request.UpdateReviewStatusRequest;
import be.web_ban_sach.dto.response.BookReviewBreakdownResponse;
import be.web_ban_sach.dto.response.PageResponse;
import be.web_ban_sach.dto.response.ReviewResponse;
import be.web_ban_sach.entity.Book;
import be.web_ban_sach.entity.Order;
import be.web_ban_sach.entity.Review;
import be.web_ban_sach.entity.User;
import be.web_ban_sach.entity.enums.ReviewStatus;
import be.web_ban_sach.exception.ResourceNotFoundException;
import be.web_ban_sach.repository.BookRepository;
import be.web_ban_sach.repository.OrderItemRepository;
import be.web_ban_sach.repository.ReviewRepository;
import be.web_ban_sach.repository.UserRepository;
import be.web_ban_sach.service.ReviewService;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

/**
 * Cài đặt nghiệp vụ đánh giá sách, tự động xác thực đơn hàng mua thành công và kiểm duyệt.
 */
@Service
@RequiredArgsConstructor
public class ReviewServiceImpl implements ReviewService {

    private static final Logger log = LoggerFactory.getLogger(ReviewServiceImpl.class);

    private final ReviewRepository reviewRepository;
    private final BookRepository bookRepository;
    private final UserRepository userRepository;
    private final OrderItemRepository orderItemRepository;
    private final be.web_ban_sach.service.AdminNotificationService adminNotificationService;

    @Override
    @Transactional
    public ReviewResponse createReview(Long userId, CreateReviewRequest request) {
        Book book = bookRepository.findById(request.getBookId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sách với ID: " + request.getBookId()));

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng với ID: " + userId));

        // 1. TỰ ĐỘNG KIỂM TRA KHÁCH HÀNG ĐÃ TỪNG MUA CUỐN SÁCH NÀY THÀNH CÔNG CHƯA
        List<Order> purchasedOrders = orderItemRepository.findPurchasedOrders(userId, book.getId());
        boolean isVerifiedPurchase = !purchasedOrders.isEmpty();
        Order order = isVerifiedPurchase ? purchasedOrders.get(0) : null;

        // 2. Nếu người dùng đã từng đánh giá cuốn sách này, cho phép cập nhật lại đánh giá
        Optional<Review> existingOpt = reviewRepository.findByBookIdAndUserId(book.getId(), userId);
        Review review;
        if (existingOpt.isPresent()) {
            review = existingOpt.get();
            review.setRating(request.getRating());
            review.setComment(request.getComment().trim());
            review.setIsVerifiedPurchase(isVerifiedPurchase);
            if (order != null) {
                review.setOrder(order);
            }
            review.setStatus(ReviewStatus.approved);
        } else {
            review = Review.builder()
                    .book(book)
                    .user(user)
                    .order(order)
                    .rating(request.getRating())
                    .comment(request.getComment().trim())
                    .isVerifiedPurchase(isVerifiedPurchase)
                    .status(ReviewStatus.approved)
                    .build();
        }

        Review savedReview = reviewRepository.save(review);
        log.info("Người dùng [{}] đã gửi đánh giá cho sách [{}]: {} sao (Verified: {})",
                user.getEmail(), book.getTitle(), savedReview.getRating(), isVerifiedPurchase);
        if (savedReview.getRating() != null && savedReview.getRating() <= 2) {
            String comment = savedReview.getComment() != null ? savedReview.getComment() : "";
            adminNotificationService.notifyAfterCommit(be.web_ban_sach.service.AdminNotificationService.TYPE_REVIEW,
                    "Đánh giá " + savedReview.getRating() + " sao cho \"" + book.getTitle() + "\"",
                    (user.getFullName() != null ? user.getFullName() : user.getEmail()) + ": "
                            + (comment.length() > 120 ? comment.substring(0, 119) + "…" : comment),
                    "/admin/reviews?rating=" + savedReview.getRating());
        }

        return ReviewResponse.fromEntity(savedReview);
    }

    @Override
    @Transactional(readOnly = true)
    public BookReviewBreakdownResponse getBookReviews(Long bookId, int page, int size) {
        if (!bookRepository.existsById(bookId)) {
            throw new ResourceNotFoundException("Không tìm thấy sách với ID: " + bookId);
        }

        // 1. Lấy danh sách đánh giá đã duyệt có phân trang
        Pageable pageable = PageRequest.of(Math.max(0, page), (size > 0 ? size : 5), Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<Review> reviewPage = reviewRepository.findByBookIdAndStatusOrderByCreatedAtDesc(bookId, ReviewStatus.approved, pageable);
        Page<ReviewResponse> responsePage = reviewPage.map(ReviewResponse::fromEntity);

        // 2. Tính điểm trung bình và tổng số đánh giá
        List<Object[]> summaryRows = reviewRepository.getRatingSummaryByBookIdAndStatus(bookId, ReviewStatus.approved);
        double averageRating = 0.0;
        long totalReviews = 0L;
        if (!summaryRows.isEmpty() && summaryRows.get(0) != null) {
            Object[] row = summaryRows.get(0);
            double avg = row[0] != null ? ((Number) row[0]).doubleValue() : 0.0;
            totalReviews = row[1] != null ? ((Number) row[1]).longValue() : 0L;
            averageRating = Math.round(avg * 10.0) / 10.0;
        }

        // 3. Đếm số lượng đánh giá theo từng mức sao (1-5 sao)
        long star1 = 0, star2 = 0, star3 = 0, star4 = 0, star5 = 0;
        List<Object[]> starCounts = reviewRepository.getRatingCountsByStar(bookId, ReviewStatus.approved);
        for (Object[] row : starCounts) {
            if (row[0] != null && row[1] != null) {
                int star = ((Number) row[0]).intValue();
                long count = ((Number) row[1]).longValue();
                switch (star) {
                    case 1 -> star1 = count;
                    case 2 -> star2 = count;
                    case 3 -> star3 = count;
                    case 4 -> star4 = count;
                    case 5 -> star5 = count;
                }
            }
        }

        return BookReviewBreakdownResponse.builder()
                .averageRating(averageRating)
                .totalReviews(totalReviews)
                .star1Count(star1)
                .star2Count(star2)
                .star3Count(star3)
                .star4Count(star4)
                .star5Count(star5)
                .reviews(PageResponse.fromPage(responsePage))
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<ReviewResponse> getAdminReviews(AdminReviewFilterRequest filterRequest) {
        Specification<Review> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (filterRequest.getBookId() != null) {
                predicates.add(cb.equal(root.get("book").get("id"), filterRequest.getBookId()));
            }
            if (filterRequest.getUserId() != null) {
                predicates.add(cb.equal(root.get("user").get("id"), filterRequest.getUserId()));
            }
            if (filterRequest.getStatus() != null) {
                predicates.add(cb.equal(root.get("status"), filterRequest.getStatus()));
            }
            if (filterRequest.getRating() != null) {
                predicates.add(cb.equal(root.get("rating"), filterRequest.getRating()));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };

        Pageable pageable = PageRequest.of(
                Math.max(0, filterRequest.getPage() != null ? filterRequest.getPage() : 0),
                (filterRequest.getSize() != null && filterRequest.getSize() > 0) ? filterRequest.getSize() : 10,
                Sort.by(Sort.Direction.DESC, "createdAt")
        );

        Page<Review> page = reviewRepository.findAll(spec, pageable);
        return PageResponse.fromPage(page.map(ReviewResponse::fromEntity));
    }

    @Override
    @Transactional
    public ReviewResponse updateReviewStatus(Long reviewId, UpdateReviewStatusRequest request) {
        Review review = reviewRepository.findById(reviewId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đánh giá với ID: " + reviewId));

        review.setStatus(request.getStatus());
        Review updated = reviewRepository.save(review);
        log.info("Admin cập nhật trạng thái đánh giá ID [{}] sang [{}]", reviewId, request.getStatus());

        return ReviewResponse.fromEntity(updated);
    }

    @Override
    @Transactional
    public void deleteReview(Long reviewId) {
        Review review = reviewRepository.findById(reviewId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đánh giá với ID: " + reviewId));
        reviewRepository.delete(review);
        log.info("Admin đã xóa vĩnh viễn đánh giá ID [{}]", reviewId);
    }
}
