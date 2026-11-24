package be.web_ban_sach.dto.response;

import be.web_ban_sach.entity.UserAddress;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserAddressResponse {

    private Long id;
    private Long userId;
    private String recipientName;
    private String recipientPhone;
    private String province;
    private String district;
    private String ward;
    private String streetAddress;
    private String fullAddress;
    private Boolean isDefault;

    public static UserAddressResponse fromEntity(UserAddress a) {
        if (a == null) return null;
        // Bỏ qua phần trống (địa chỉ theo địa giới mới không có Quận/Huyện)
        String full = java.util.stream.Stream.of(a.getStreetAddress(), a.getWard(), a.getDistrict(), a.getProvince())
                .filter(part -> part != null && !part.isBlank())
                .collect(java.util.stream.Collectors.joining(", "));
        return UserAddressResponse.builder()
                .id(a.getId())
                .userId(a.getUser() != null ? a.getUser().getId() : null)
                .recipientName(a.getRecipientName())
                .recipientPhone(a.getRecipientPhone())
                .province(a.getProvince())
                .district(a.getDistrict())
                .ward(a.getWard())
                .streetAddress(a.getStreetAddress())
                .fullAddress(full)
                .isDefault(a.getIsDefault())
                .build();
    }
}
