package be.web_ban_sach.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

/**
 * Ngoại lệ ném ra khi người dùng không đủ quyền hạn thực hiện hành động
 * (ví dụ: Khách hàng truy cập route của Admin, nhân viên xóa tài khoản quản trị)
 */
@ResponseStatus(HttpStatus.FORBIDDEN)
public class ForbiddenException extends RuntimeException {

    public ForbiddenException(String message) {
        super(message);
    }
}
