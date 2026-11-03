package be.web_ban_sach.dto.response;

import lombok.*;
import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PurchaseOrderItemResponse {
    private Long id;
    private Long bookId;
    private String bookTitle;
    private String bookSku;
    private String bookThumbnail;
    private Integer quantity;
    private BigDecimal importPrice;
    private BigDecimal discountRate;
    private BigDecimal totalPrice;
    private String note;
}

