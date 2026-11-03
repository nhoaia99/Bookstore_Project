package be.web_ban_sach.dto.response;

import be.web_ban_sach.entity.enums.MovementType;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class InventoryMovementResponse {
    private Long id;
    private Long bookId;
    private String bookTitle;
    private String bookSku;
    private MovementType movementType;
    private String referenceType;
    private Long referenceId;
    private String referenceCode;
    private Integer quantityChange;
    private Integer previousStock;
    private Integer remainingStock;
    private BigDecimal unitCost;
    private Long performedById;
    private String performedByName;
    private String note;
    private LocalDateTime createdAt;
}

