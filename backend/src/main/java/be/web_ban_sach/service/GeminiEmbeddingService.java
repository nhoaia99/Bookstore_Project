package be.web_ban_sach.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.time.Duration;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class GeminiEmbeddingService {

    private static final Logger log = LoggerFactory.getLogger(GeminiEmbeddingService.class);

    @Value("${gemini.api.key}")
    private String geminiApiKey;

    @Value("${gemini.api.embedding-model:gemini-embedding-001}")
    private String embeddingModel;

    public List<Double> getEmbedding(String text) {
        try {
            SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
            factory.setConnectTimeout(Duration.ofSeconds(5));
            factory.setReadTimeout(Duration.ofSeconds(10));
            RestTemplate restTemplate = new RestTemplate(factory);

            String url = "https://generativelanguage.googleapis.com/v1beta/models/"
                    + embeddingModel + ":embedContent?key=" + geminiApiKey;

            Map<String, Object> requestBody = new HashMap<>();
            requestBody.put("model", "models/" + embeddingModel);
            requestBody.put("content", Map.of("parts", List.of(Map.of("text", text))));

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);

            ResponseEntity<Map> response = restTemplate.postForEntity(
                    url, new HttpEntity<>(requestBody, headers), Map.class);

            if (response.getStatusCode() == HttpStatus.OK && response.getBody() != null) {
                Map<?, ?> embeddingMap = (Map<?, ?>) response.getBody().get("embedding");
                if (embeddingMap != null) {
                    List<?> values = (List<?>) embeddingMap.get("values");
                    if (values != null) {
                        return values.stream()
                                .map(v -> ((Number) v).doubleValue())
                                .collect(Collectors.toList());
                    }
                }
            }
        } catch (Exception e) {
            log.error("Lỗi khi gọi Gemini Embedding API: {}", e.getMessage());
        }
        return null;
    }
}