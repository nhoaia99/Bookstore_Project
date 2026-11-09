package be.web_ban_sach;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableAsync
@EnableScheduling
public class WebBanSachApplication {

    public static void main(String[] args) {
        SpringApplication.run(WebBanSachApplication.class, args);
    }

    // 👇 Thêm Bean ObjectMapper này vào để giải quyết lỗi thiếu bean
    @Bean
    public ObjectMapper objectMapper() {
        return new ObjectMapper();
    }
}