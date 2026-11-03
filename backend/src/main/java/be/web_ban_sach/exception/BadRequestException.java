package be.web_ban_sach.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

/**
 * Ngoại lệ ném ra khi yêu cầu từ Client vi phạm logic nghiệp vụ
 * (ví dụ: giỏ hàng rỗng, số lượng tồn kho không đủ, mã coupon hết hạn, v.v.)
 */
@ResponseStatus(HttpStatus.BAD_REQUEST)
public class BadRequestException extends RuntimeException {

    public BadRequestException(String message) {
        super(message);
    }

    public BadRequestException(String message, Throwable cause) {
        super(message, cause);
    }
}
