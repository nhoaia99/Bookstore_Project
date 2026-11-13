package be.web_ban_sach.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.time.Duration;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class AdminChatService {

    private static final Logger log = LoggerFactory.getLogger(AdminChatService.class);
    private static final String FALLBACK = "Xin lỗi, trợ lý đang bận hoặc gặp lỗi khi lấy số liệu. Bạn thử lại sau nhé.";
    private static final int MAX_ROUNDS = 5;

    private final AdminReportService reports;
    private final ObjectMapper om;

    @Value("${gemini.api.key}")
    private String apiKey;

    @Value("${gemini.api.chat-model:gemini-3.5-flash-lite}")
    private String model;

    public record HistoryItem(String role, String text) {}

    private static final String TOOLS = """
    [{"functionDeclarations":[
      {"name":"get_sales_summary","description":"Tổng quan bán hàng trong một khoảng ngày: số đơn hợp lệ (không tính đơn hủy), doanh thu, giá trị đơn trung bình, lợi nhuận gộp ước tính, và số đơn theo từng trạng thái.",
       "parameters":{"type":"object","properties":{"from_date":{"type":"string","description":"YYYY-MM-DD"},"to_date":{"type":"string","description":"YYYY-MM-DD"}}}},
      {"name":"get_top_selling_books","description":"Sách bán chạy nhất. Không truyền ngày thì xếp theo tổng số đã bán từ trước đến nay; có ngày thì tính theo khoảng đó.",
       "parameters":{"type":"object","properties":{"from_date":{"type":"string"},"to_date":{"type":"string"},"limit":{"type":"integer"},"sort_by":{"type":"string","enum":["quantity","revenue"]}}}},
      {"name":"get_low_stock_books","description":"Tồn kho: tổng số đầu sách, tổng số cuốn, giá trị tồn kho theo giá vốn, và danh sách sách tồn thấp.",
       "parameters":{"type":"object","properties":{"threshold":{"type":"integer","description":"ngưỡng tồn kho, mặc định 10"},"limit":{"type":"integer"}}}},
      {"name":"get_revenue_by_period","description":"Doanh thu và số đơn theo từng ngày hoặc từng tháng trong một khoảng.",
       "parameters":{"type":"object","properties":{"from_date":{"type":"string"},"to_date":{"type":"string"},"group_by":{"type":"string","enum":["day","month"]}}}},
      {"name":"get_sales_by_category","description":"Số lượng bán và doanh thu theo danh mục/thể loại sách trong một khoảng.",
       "parameters":{"type":"object","properties":{"from_date":{"type":"string"},"to_date":{"type":"string"}}}},
      {"name":"find_book","description":"Tra cứu một cuốn sách theo tên: giá, giá vốn, tồn kho, đã bán, lượt xem.",
       "parameters":{"type":"object","properties":{"keyword":{"type":"string"}},"required":["keyword"]}},
      {"name":"get_supplier_debts","description":"Danh sách nhà cung cấp còn công nợ phải trả.","parameters":{"type":"object","properties":{}}},
      {"name":"get_purchase_orders","description":"Các phiếu nhập kho gần đây, có thể lọc theo trạng thái.",
       "parameters":{"type":"object","properties":{"status":{"type":"string","enum":["draft","pending_approval","completed","cancelled"]}}}},
      {"name":"get_recent_inventory_movements","description":"Lịch sử nhập/xuất/điều chỉnh kho của sách theo tên.",
       "parameters":{"type":"object","properties":{"keyword":{"type":"string"},"limit":{"type":"integer"}},"required":["keyword"]}}
    ]}]
    """;

    private String systemPrompt() {
        return "Bạn là trợ lý phân tích số liệu cho quản trị viên cửa hàng sách BookStore. Hôm nay là " + LocalDate.now()
                + ". Luôn dùng công cụ để lấy số liệu thật, TUYỆT ĐỐI không đoán hay bịa số. "
                + "Nếu không có công cụ phù hợp hoặc không có dữ liệu, hãy nói rõ là chưa có. "
                + "Hiểu các cách nói thời gian như 'hôm nay', 'tuần này', 'tháng này', 'tháng trước' và đổi sang from_date/to_date đúng. "
                + "Trả lời tiếng Việt, ngắn gọn, đi thẳng vào số liệu. Tiền định dạng như 1.250.000 đ. "
                + "Trình bày bằng gạch đầu dòng đơn giản, không dùng bảng markdown. "
                + "Nếu số liệu có điểm đáng chú ý (sách sắp hết hàng, doanh thu giảm), hãy nêu thêm một gợi ý ngắn. "
                + "Nếu câu hỏi mơ hồ, chọn cách hiểu hợp lý nhất và nói rõ bạn đã hiểu thế nào.";
    }

    public String chat(String message, List<HistoryItem> history) {
        try {
            ArrayNode contents = om.createArrayNode();
            if (history != null) {
                int from = Math.max(0, history.size() - 8);
                for (HistoryItem h : history.subList(from, history.size())) {
                    if (h == null || h.text() == null || h.text().isBlank()) continue;
                    String role = "user".equals(h.role()) ? "user" : "model";
                    if (contents.isEmpty() && role.equals("model")) continue;
                    addText(contents, role, h.text().length() > 600 ? h.text().substring(0, 600) : h.text());
                }
            }
            // Gộp lượt trùng vai ở cuối nếu có
            if (!contents.isEmpty() && "user".equals(contents.get(contents.size() - 1).path("role").asText())) {
                contents.remove(contents.size() - 1);
            }
            addText(contents, "user", message);

            for (int round = 0; round < MAX_ROUNDS; round++) {
                JsonNode modelContent = callGemini(contents);
                if (modelContent == null) return FALLBACK;

                List<JsonNode> calls = new java.util.ArrayList<>();
                StringBuilder text = new StringBuilder();
                for (JsonNode p : modelContent.path("parts")) {
                    if (p.has("functionCall")) calls.add(p.get("functionCall"));
                    else if (p.has("text") && !p.path("thought").asBoolean(false)) text.append(p.get("text").asText());
                }
                if (calls.isEmpty()) {
                    return text.length() > 0 ? text.toString().trim() : FALLBACK;
                }

                // Giữ NGUYÊN nội dung model trả về (kể cả thoughtSignature) rồi đính kèm kết quả công cụ
                contents.add(modelContent);
                ObjectNode toolTurn = om.createObjectNode().put("role", "user");
                ArrayNode parts = toolTurn.putArray("parts");
                for (JsonNode call : calls) {
                    String name = call.path("name").asText();
                    Object result;
                    try {
                        result = reports.run(name, call.path("args"));
                    } catch (Exception e) {
                        log.error("Lỗi công cụ {}: {}", name, e.getMessage());
                        result = Map.of("error", "Không lấy được số liệu");
                    }
                    log.info("Admin chat gọi công cụ {} args={}", name, call.path("args"));
                    ObjectNode fr = parts.addObject().putObject("functionResponse");
                    fr.put("name", name);
                    fr.putObject("response").set("result", om.valueToTree(result));
                }
                contents.add(toolTurn);
            }
            return FALLBACK;
        } catch (Exception e) {
            log.error("Lỗi admin chat: {}", e.getMessage());
            return FALLBACK;
        }
    }

    private void addText(ArrayNode contents, String role, String text) {
        ObjectNode turn = om.createObjectNode().put("role", role);
        turn.putArray("parts").addObject().put("text", text);
        contents.add(turn);
    }

    private JsonNode callGemini(ArrayNode contents) throws Exception {
        ObjectNode body = om.createObjectNode();
        body.putObject("systemInstruction").putArray("parts").addObject().put("text", systemPrompt());
        body.set("contents", contents);
        body.set("tools", om.readTree(TOOLS));
        body.putObject("generationConfig").put("maxOutputTokens", 1500).put("temperature", 0.2);

        SimpleClientHttpRequestFactory f = new SimpleClientHttpRequestFactory();
        f.setConnectTimeout(Duration.ofSeconds(5));
        f.setReadTimeout(Duration.ofSeconds(40));
        RestTemplate rt = new RestTemplate(f);

        String url = "https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent?key=" + apiKey;
        HttpHeaders h = new HttpHeaders();
        h.setContentType(MediaType.APPLICATION_JSON);
        String resp = rt.postForObject(url, new HttpEntity<>(om.writeValueAsString(body), h), String.class);
        JsonNode content = om.readTree(resp).path("candidates").path(0).path("content");
        return content.isMissingNode() ? null : content;
    }
}