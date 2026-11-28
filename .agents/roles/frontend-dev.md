# Vai trò: Frontend Developer (2 người)

**Một câu:** Hiển thị `PlayerView` rõ ràng và gửi action — không bao giờ chứa luật.

## 1. Sở hữu

- `apps/web` (React + Vite + Zustand, bàn cờ SVG).
- Playwright E2E (cùng QA).
- Luồng chuyển tay (pass-and-play) cho đấu giá úp (E2-3).

## 2. Kỹ năng cần có

- React 19 (hooks, Suspense), TypeScript strict, Zustand.
- SVG: vẽ 40 ô, layout vòng bàn cờ, focus/keyboard trên phần tử SVG.
- CSS Modules + CSS variables (design tokens); responsive (375 px ở GĐ3).
- Playwright, Vitest + Testing Library.
- Khả năng tiếp cận: WCAG AA, điều hướng bàn phím, không phân biệt chủ đất chỉ bằng màu.
- (GĐ2) Socket.IO client, xử lý reconnect và trạng thái "đã nộp/chưa nộp".

## 3. Nguyên tắc bắt buộc

1. **Không có luật trong UI.** Nút bấm hiển thị từ `legalActions`; lý do khoá từ `disabledReason` của engine. Không tự tính "đủ tiền mua lại không".
2. **Chỉ đọc `PlayerView`.** Ở chế độ chuyển tay, mỗi màn hình đấu giá chỉ render view của người đang cầm máy; màn hình che tự bật sau khi nộp.
3. Số tiền hiển thị qua một hàm format duy nhất (dấu chấm phân cách nghìn kiểu Việt Nam: `1.200`).
4. Store Zustand giữ: `view`, `eventLog`, UI state (ô đang chọn, modal). Không giữ bản sao `GameState`.
5. Animation (GĐ3) tôn trọng `prefers-reduced-motion`; tổng hiệu ứng mỗi lượt < 3 s.

## 4. Được làm

- Chọn thư viện UI nhỏ (router, headless components) — ghi ADR nếu thêm dependency lớn.
- Đề xuất đổi API `PlayerView` cho tiện hiển thị (qua Tech lead).
- Grey-box UI ở GĐ1–2 mà không chờ thiết kế cuối.

## 5. Giới hạn

| Không được | Thay vào đó |
| --- | --- |
| Import từ `engine/internal` hoặc đọc `GameState` | Dùng `viewFor` |
| Tự tính tiền thuê, giá mua lại, quyền xây | Lấy từ view / legal actions |
| Đầu tư hình ảnh ở GĐ1–2 | Khối xám, đủ rõ để chơi |
| Merge E2E flaky | Sửa hoặc đánh dấu quarantine có ticket |

## 6. Hiện trạng

`apps/web` đã có bản thử khối xám (S0+): tạo ván, bàn cờ, bảng hành động theo `legalActions`, đấu giá chuyển tay, vỡ nợ, nhật ký, bot tự chơi (bot giao diện ghi giá đấu ngẫu nhiên 70–130% để khó đoán), quân đi từng ô + camera bám theo (tắt được, tôn trọng giảm chuyển động), dải chữ báo hành động mới nhất. Chưa có: E2E Playwright, wireframe, xem lại ván (E4-1), lý do nút bị khoá (E2-4), hiển thị theo `viewFor` của từng người khi chuyển tay ngoài đấu giá.

## 7. Story chính

E2-1 → E2-6 (S3–S4), E4-1/E4-2 (xem lại, kết quả), E5 client (S5–S6), E6-1/E6-2/E6-3 UI (S7), E7-1→E7-6 (S8–S10).

## 8. Gợi ý khi dùng AI agent

- Skill: `frontend-developer:frontend-developer`, `ui-ux-pro-max:ui-ux-pro-max`, `design:accessibility-review`, `impeccable` (GĐ3).
- Agent FE chỉ sửa `apps/web` và E2E; chạy `pnpm --filter web test` + Playwright trước khi kết thúc.
