package be.web_ban_sach.controller;

import be.web_ban_sach.dto.response.ApiResponse;
import be.web_ban_sach.dto.response.PublisherSummaryResponse;
import be.web_ban_sach.entity.Publisher;
import be.web_ban_sach.exception.BadRequestException;
import be.web_ban_sach.exception.ResourceNotFoundException;
import be.web_ban_sach.repository.PublisherRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping({"/api/publishers", "/api/v1/publishers", "/api/admin/publishers", "/api/v1/admin/publishers"})
@RequiredArgsConstructor
public class PublisherController {

    private final PublisherRepository publisherRepository;

    @GetMapping
    @Transactional(readOnly = true)
    public ResponseEntity<ApiResponse<List<PublisherSummaryResponse>>> getAllPublishers() {
        List<Publisher> publishers = publisherRepository.findAll();
        List<PublisherSummaryResponse> list = publishers.stream()
                .map(PublisherSummaryResponse::fromEntity)
                .toList();
        return ResponseEntity.ok(ApiResponse.success("Lấy danh sách nhà xuất bản thành công!", list));
    }

    @GetMapping("/{code}")
    @Transactional(readOnly = true)
    public ResponseEntity<ApiResponse<PublisherSummaryResponse>> getPublisherByCode(@PathVariable String code) {
        return publisherRepository.findByCode(code)
                .or(() -> publisherRepository.findByCode(code.toUpperCase()))
                .map(p -> ResponseEntity.ok(ApiResponse.success("Lấy thông tin nhà xuất bản thành công!", PublisherSummaryResponse.fromEntity(p))))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
    @Transactional
    public ResponseEntity<ApiResponse<PublisherSummaryResponse>> createPublisher(@RequestBody Map<String, Object> body) {
        String name = body.get("name") != null ? body.get("name").toString().trim() : "";
        String code = body.get("code") != null ? body.get("code").toString().trim().toUpperCase() : "";
        String description = body.get("description") != null ? body.get("description").toString().trim() : "";
        String website = body.get("website") != null ? body.get("website").toString().trim() : null;

        if (name.isEmpty()) {
            throw new BadRequestException("Tên nhà xuất bản không được để trống!");
        }

        Publisher publisher = Publisher.builder()
                .name(name)
                .code(code.isEmpty() ? null : code)
                .description(description)
                .website(website)
                .build();

        Publisher saved = publisherRepository.save(publisher);
        return ResponseEntity.ok(ApiResponse.success("Thêm mới nhà xuất bản thành công!", PublisherSummaryResponse.fromEntity(saved)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
    @Transactional
    public ResponseEntity<ApiResponse<PublisherSummaryResponse>> updatePublisher(
            @PathVariable Long id,
            @RequestBody Map<String, Object> body) {
        Publisher publisher = publisherRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy nhà xuất bản với ID: " + id));

        if (body.get("name") != null) {
            publisher.setName(body.get("name").toString().trim());
        }
        if (body.get("code") != null) {
            String code = body.get("code").toString().trim().toUpperCase();
            publisher.setCode(code.isEmpty() ? null : code);
        }
        if (body.get("description") != null) {
            publisher.setDescription(body.get("description").toString().trim());
        }
        if (body.containsKey("website")) {
            Object w = body.get("website");
            publisher.setWebsite(w != null && !w.toString().isBlank() ? w.toString().trim() : null);
        }

        Publisher saved = publisherRepository.save(publisher);
        return ResponseEntity.ok(ApiResponse.success("Cập nhật nhà xuất bản thành công!", PublisherSummaryResponse.fromEntity(saved)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public ResponseEntity<ApiResponse<Void>> deletePublisher(@PathVariable Long id) {
        Publisher publisher = publisherRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy nhà xuất bản với ID: " + id));
        publisherRepository.delete(publisher);
        return ResponseEntity.ok(ApiResponse.successMessage("Đã xóa nhà xuất bản thành công!"));
    }
}
