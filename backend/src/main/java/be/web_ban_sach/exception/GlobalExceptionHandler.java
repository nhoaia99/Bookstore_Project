package be.web_ban_sach.exception;

import be.web_ban_sach.dto.response.ApiResponse;
import jakarta.validation.ConstraintViolationException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.validation.FieldError;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

import java.util.HashMap;
import java.util.Map;

/**
 * Bộ xử lý ngoại lệ tập trung toàn cục (Global Exception Handler)
 * Đảm bảo mọi lỗi hệ thống đều được chuẩn hóa về định dạng ApiResponse<T>.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    // ====================================================================
    // 1. LỖI TÀI NGUYÊN KHÔNG TÌM THẤY (404 NOT FOUND)
    // ====================================================================
    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<ApiResponse<Void>> handleResourceNotFoundException(ResourceNotFoundException ex) {
        log.warn("Resource not found: {}", ex.getMessage());
        return ResponseEntity
                .status(HttpStatus.NOT_FOUND)
                .body(ApiResponse.error(ex.getMessage()));
    }

    // ====================================================================
    // 2. LỖI YÊU CẦU NGHIỆP VỤ KHÔNG HỢP LỆ (400 BAD REQUEST)
    // ====================================================================
    @ExceptionHandler(BadRequestException.class)
    public ResponseEntity<ApiResponse<Void>> handleBadRequestException(BadRequestException ex) {
        log.warn("Bad request: {}", ex.getMessage());
        return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body(ApiResponse.error(ex.getMessage()));
    }

    // ====================================================================
    // 3. LỖI VALIDATION DỮ LIỆU ĐẦU VÀO (@Valid DTO) (400 BAD REQUEST)
    // ====================================================================
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiResponse<Void>> handleValidationExceptions(MethodArgumentNotValidException ex) {
        Map<String, String> errors = new HashMap<>();
        ex.getBindingResult().getAllErrors().forEach(error -> {
            String fieldName = ((FieldError) error).getField();
            String errorMessage = error.getDefaultMessage();
            errors.put(fieldName, errorMessage);
        });

        log.warn("Validation failed: {}", errors);
        return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body(ApiResponse.error("Dữ liệu đầu vào không hợp lệ. Vui lòng kiểm tra lại!", errors));
    }

    // ====================================================================
    // 4. LỖI VI PHẠM RÀNG BUỘC THUỘC TÍNH (ConstraintViolation) (400)
    // ====================================================================
    @ExceptionHandler(ConstraintViolationException.class)
    public ResponseEntity<ApiResponse<Void>> handleConstraintViolationException(ConstraintViolationException ex) {
        log.warn("Constraint violation: {}", ex.getMessage());
        return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body(ApiResponse.error("Vi phạm ràng buộc dữ liệu: " + ex.getMessage()));
    }

    // ====================================================================
    // 5. LỖI RÀNG BUỘC TOÀN VẸN CƠ SỞ DỮ LIỆU (DataIntegrityViolation) (409)
    // (Bắt lỗi trùng lặp Unique Key email, isbn, sku hoặc khóa ngoại Foreign Key)
    // ====================================================================
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ApiResponse<Void>> handleDataIntegrityViolationException(DataIntegrityViolationException ex) {
        log.error("Database integrity violation: {}", ex.getMessage());
        String msg = "Lỗi vi phạm ràng buộc toàn vẹn cơ sở dữ liệu: Dữ liệu đã tồn tại (email/ISBN/SKU trùng lặp) hoặc bản ghi đang được tham chiếu trong đơn hàng khác.";
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(ApiResponse.error(msg));
    }

    // ====================================================================
    // 6. LỖI XÁC THỰC DANH TÍNH (401 UNAUTHORIZED)
    // ====================================================================
    @ExceptionHandler({UnauthorizedException.class, AuthenticationException.class})
    public ResponseEntity<ApiResponse<Void>> handleUnauthorizedException(Exception ex) {
        log.warn("Unauthorized access: {}", ex.getMessage());
        return ResponseEntity
                .status(HttpStatus.UNAUTHORIZED)
                .body(ApiResponse.error("Xác thực danh tính thất bại: " + ex.getMessage()));
    }

    // ====================================================================
    // 7. LỖI PHÂN QUYỀN TRUY CẬP (403 FORBIDDEN)
    // ====================================================================
    @ExceptionHandler({ForbiddenException.class, AccessDeniedException.class})
    public ResponseEntity<ApiResponse<Void>> handleAccessDeniedException(Exception ex) {
        log.warn("Access denied: {}", ex.getMessage());
        return ResponseEntity
                .status(HttpStatus.FORBIDDEN)
                .body(ApiResponse.error("Bạn không có quyền hạn thực hiện thao tác này!"));
    }

    // ====================================================================
    // 8. LỖI VƯỢT QUÁ DUNG LƯỢNG FILE UPLOAD (400 BAD REQUEST)
    // ====================================================================
    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<ApiResponse<Void>> handleMaxUploadSizeExceeded(MaxUploadSizeExceededException ex) {
        log.warn("Upload size exceeded: {}", ex.getMessage());
        return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body(ApiResponse.error("Dung lượng file tải lên vượt quá giới hạn cho phép (Tối đa 15MB)!"));
    }

    // ====================================================================
    // 9. LỖI PHƯƠNG THỨC HTTP KHÔNG HỖ TRỢ (405 METHOD NOT ALLOWED)
    // ====================================================================
    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<ApiResponse<Void>> handleMethodNotSupported(HttpRequestMethodNotSupportedException ex) {
        return ResponseEntity
                .status(HttpStatus.METHOD_NOT_ALLOWED)
                .body(ApiResponse.error("Phương thức HTTP " + ex.getMethod() + " không được hỗ trợ cho endpoint này!"));
    }

    // ====================================================================
    // 10. BẮT TẤT CẢ NGOẠI LỆ HỆ THỐNG KHÔNG MONG MUỐN (500 INTERNAL SERVER ERROR)
    // ====================================================================
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiResponse<Void>> handleGlobalException(Exception ex) {
        log.error("Internal server error: ", ex);
        return ResponseEntity
                .status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(ApiResponse.error("Đã xảy ra lỗi nội bộ trên máy chủ. Vui lòng liên hệ quản trị viên hoặc thử lại sau!"));
    }
}
