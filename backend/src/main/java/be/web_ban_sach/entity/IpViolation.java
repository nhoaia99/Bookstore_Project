package be.web_ban_sach.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "ip_violations")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class IpViolation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "ip_address", nullable = false, length = 45)
    private String ipAddress;

    @Column(name = "violation_type", nullable = false, length = 100)
    @Builder.Default
    private String violationType = "RATE_LIMIT_EXCEEDED";

    @Column(name = "request_count", nullable = false)
    @Builder.Default
    private int requestCount = 101;

    @Column(name = "endpoint", length = 255)
    private String endpoint;

    @Column(name = "http_method", length = 10)
    private String httpMethod;

    @Column(name = "user_id")
    private Long userId;

    @Column(name = "user_agent", length = 500)
    private String userAgent;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;
}

