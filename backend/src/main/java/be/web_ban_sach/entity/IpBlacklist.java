package be.web_ban_sach.entity;

import be.web_ban_sach.entity.enums.BanStatus;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "ip_blacklist")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class IpBlacklist {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "ip_address", nullable = false, unique = true, length = 45)
    private String ipAddress;

    @Column(name = "violation_count_today", nullable = false)
    @Builder.Default
    private int violationCountToday = 0;

    @Column(name = "violation_days_count", nullable = false)
    @Builder.Default
    private int violationDaysCount = 0;

    @Enumerated(EnumType.STRING)
    @Column(name = "ban_status", nullable = false, columnDefinition = "ENUM('none', 'temp_banned', 'permanently_banned') DEFAULT 'none'")
    @Builder.Default
    private BanStatus banStatus = BanStatus.none;

    @Column(name = "banned_until")
    private LocalDateTime bannedUntil;

    @Column(name = "reason", length = 255)
    private String reason;

    @Column(name = "last_violation_at")
    private LocalDateTime lastViolationAt;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    public boolean isBanned() {
        if (banStatus == BanStatus.permanently_banned) {
            return true;
        }
        if (banStatus == BanStatus.temp_banned) {
            return bannedUntil != null && bannedUntil.isAfter(LocalDateTime.now());
        }
        return false;
    }
}

