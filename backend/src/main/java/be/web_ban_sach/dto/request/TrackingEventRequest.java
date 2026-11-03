package be.web_ban_sach.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.*;

import java.util.Map;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TrackingEventRequest {

    private String sessionId;

    @NotBlank(message = "actionType không được để trống")
    private String actionType; // PAGE_VIEW, SEARCH, VIEW_BOOK, ADD_TO_CART, REMOVE_FROM_CART, CLICK_BANNER, CHECKOUT_START, PURCHASE_SUCCESS, PREVIEW_SAMPLE...

    private Long targetId; // book_id, category_id, order_id...

    private Map<String, Object> metadata; // {"path": "/books/...", "keyword": "...", "dwell_seconds": 30, ...}
}

