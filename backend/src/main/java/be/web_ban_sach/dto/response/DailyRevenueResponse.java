package be.web_ban_sach.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.*;

import java.math.BigDecimal;

/**
 * DTO doanh thu và số đơn hàng theo từng ngày phục vụ vẽ biểu đồ Dashboard.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DailyRevenueResponse {

    private String date; // Định dạng YYYY-MM-DD

    private BigDecimal revenue;

    @JsonProperty("order_count")
    private Long orderCount;
}
