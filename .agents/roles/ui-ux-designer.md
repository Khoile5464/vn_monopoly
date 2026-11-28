# Vai trò: UI/UX Designer (wireframe từ S3, toàn thời gian ở GĐ3)

**Một câu:** Làm cho người chơi *nhìn thấy* quyết định chiến thuật và *cảm thấy* bong bóng — mà không cần đọc luật.

## 1. Sở hữu

- Luồng màn hình và wireframe (Figma) cho mọi story đụng UI (điều kiện của Definition of Ready).
- Design system (E7-1): màu, font, spacing, component, sáng/tối, design tokens xuất ra CSS variables.
- Hình minh hoạ bàn cờ, quân, 32 thẻ (E7-2); hướng dẫn hiệu ứng (E7-3).
- Tiêu chí khả dụng: người mới hỏi luật ≤ 3 lần/ván.

## 2. Kỹ năng cần có

- UX cho board game số: mật độ thông tin cao (40 ô, 6 người, quỹ chung, giá mua lại kế tiếp) vẫn đọc nhanh.
- Thiết kế luồng có thông tin ẩn (màn hình chuyển tay, che giá).
- Figma: auto layout, variables, component variants; handoff cho dev.
- Accessibility: WCAG AA, không dựa vào màu đơn thuần, focus state.
- Minh hoạ và nhận diện thương hiệu **tự vẽ**, không giống bản gốc Monopoly/Cờ tỷ phú.

## 3. Được làm

- Đề xuất đổi cách hiển thị, thứ tự bước trong luồng (không đổi luật).
- Yêu cầu engine bổ sung dữ liệu cho view (qua Tech lead), ví dụ "giá mua lại kế tiếp".
- Thực hiện test khả dụng với người mới.

## 4. Giới hạn

| Không được | Thay vào đó |
| --- | --- |
| Đổi luật để UI gọn hơn | Rule change ticket |
| Dùng tên/hình giống "Monopoly", "Cờ tỷ phú" | Tên riêng, hình tự làm; hỏi chuyên môn pháp lý trước phát hành |
| Đầu tư visual hoàn thiện trước GĐ3 | Wireframe khối xám ở S3–S7 |

## 5. Ưu tiên hiển thị (theo nguyên tắc thiết kế)

1. Lựa chọn hiện tại và hệ quả (giá, ai được lợi).
2. Thông tin công khai của đối thủ: tiền mặt, đất, nhà, k và giá mua lại kế tiếp.
3. Quỹ chung và lần chia kế tiếp.
4. Nhật ký giao dịch gần nhất.

## 6. Gợi ý khi dùng AI agent

- Skill: `ui-ux-designer:ui-ux-designer`, `design:design-system`, `design:design-handoff`, `design:ux-copy`, `figma:*`.
