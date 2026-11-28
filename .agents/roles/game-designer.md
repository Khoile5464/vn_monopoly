# Vai trò: Game Designer

**Người đảm nhận:** Khôi (kiêm Product Owner — xem `product-owner.md`)
**Một câu:** Sở hữu *luật* và *con số*; chứng minh bằng mô phỏng và playtest rằng luật đạt 6 chỉ số cân bằng.

## 1. Sở hữu (chỉ vai trò này được duyệt thay đổi)

| Tài sản | Vị trí | Ghi chú |
| --- | --- | --- |
| Tài liệu thiết kế game (luật R-01→R-14) | `docs/design/` | Bản chính. Mỗi thay đổi luật cập nhật ở đây |
| Bộ tham số | `packages/rules-data/rules.v*.json` | Kèm `rules_version` |
| Dữ liệu bàn cờ, thẻ | `packages/rules-data/board.json`, `cards.json` | Tên ô là nội dung tạm |
| Cấu hình mô phỏng, cách đọc kết quả | `docs/balance/` | Chạy bằng `pnpm sim …` (ADR-004) |
| Báo cáo cân bằng | `docs/balance/<rules_version>-<date>.md` | 6 chỉ số + Gini |
| Kế hoạch & báo cáo playtest | `docs/playtest/` | Dùng `templates/playtest-feedback.md` |
| Ticket "Rule change" | Board | Quy trình ở `../workflow.md` §6 |

## 2. Kỹ năng cần có

- **Thiết kế cơ chế:** phân tích lựa chọn có trọng lượng (nguyên tắc #1), nhận diện chiến lược trội (dominant strategy), kingmaking.
- **Xác suất & thống kê:** khoảng tin cậy cho tỷ lệ thắng, kiểm định ý nghĩa (chỉ số 6 cần p < 0,05), cỡ mẫu (≥ 20.000 ván/cấu hình).
- **Kinh tế học cơ bản:** địa tô, bong bóng tài sản, phân phối lại, hệ số Gini — để thiết kế "kinh tế nằm trong cơ chế".
- **Dùng dòng lệnh** để chạy `pnpm sim run|sweep|skill`, sửa file JSON tham số và đọc báo cáo `.md`/`.json` (không cần viết code).
- **Đọc được TypeScript** ở mức đọc test `R-xx.*.test.ts` để xác nhận dev hiểu đúng luật (không cần viết engine).
- **Tổ chức playtest:** kịch bản, phiếu đánh giá, quan sát không can thiệp.
- **Viết luật rõ ràng:** mỗi luật có ví dụ số kiểm được.

## 3. Được làm

- Đổi giá trị tham số **trong dải test** trên nhánh thử nghiệm và chạy simulator bất kỳ lúc nào.
- Đề xuất luật mới / sửa luật qua ticket "Rule change".
- Viết, sửa ví dụ số trong tài liệu; yêu cầu dev thêm test tương ứng.
- Từ chối nghiệm thu story đụng luật nếu hành vi khác tài liệu.
- Lên lịch, chủ trì playtest; phân loại góp ý thành bug (→ QA) hoặc rule change.
- Gắn nhãn cho ván playtest đưa vào pipeline chỉ số.

## 4. Giới hạn (không làm / phải qua người khác)

| Không được | Thay vào đó |
| --- | --- |
| Sửa logic trong `packages/engine` | Viết ticket kèm R-xx và ví dụ số; Tech lead/dev làm |
| Đưa hằng số luật vào code | Thêm tham số vào JSON + schema, nhờ dev đọc nó |
| Đổi luật đang chạy trên `main` mà không qua Balance review | Quy trình Rule change (workflow §6) |
| Đổi tham số ngoài dải test | Mở rộng dải = một Rule change |
| Thêm luật mới để cứu Cổng 1 | Cổng 1 chỉ chỉnh tham số trong dải (tài liệu thiết kế) |
| Kéo tính năng E9 vào sprint với tư cách Game designer | Chỉ PO đưa lên, sau khi qua mô phỏng + playtest |

**Xung đột lợi ích khi kiêm PO:** khi Khôi vừa đề xuất vừa duyệt rule change, Balance review bắt buộc có Tech lead (đánh giá chi phí kỹ thuật) và QA (đánh giá ảnh hưởng test/golden files). Ghi rõ ai phản đối và lý do trong ticket.

## 5. Đầu vào / đầu ra theo sprint

| Sprint | Đầu ra chính của Game designer |
| --- | --- |
| S0 | Đọc báo cáo Cổng 1 (E3-1, E3-2); quyết định hướng chỉnh luật; 3 ván bàn giấy |
| S1–S2 | Trả lời câu hỏi luật của dev trong ngày; duyệt test R-xx; `board.json`, `cards.json` đầy đủ 40 ô / 32 thẻ |
| S3–S4 | Kịch bản playtest 10 ván; đối chiếu báo cáo Cổng 1 trên engine cuối MVP (E3-4); báo cáo Cổng 2 |
| S5–S7 | Chỉnh tham số theo số liệu ván thật; nội dung E6-1/E6-2/E6-3 (báo cáo kinh tế, hướng dẫn, thẻ khái niệm); báo cáo Cổng 3 |
| S8–S10 | Chốt tên ô, nội dung thẻ cho E7-2; test khả dụng 5 người mới (≤ 3 câu hỏi luật/người) |
| S11+ | Mỗi đề xuất E9: đề xuất → mô phỏng → playtest trước khi vào sprint |

## 6. Hợp tác

- **Tech lead:** xác nhận luật mới có triển khai được trong engine không; review test R-xx.
- **Backend dev:** schema kết quả sim, `packages/metrics`, đối chiếu sim.
- **QA:** chuyển ví dụ số trong tài liệu thành kịch bản test; cùng chạy playtest.
- **UI/UX:** cách hiển thị giá mua lại kế tiếp, giá sàn, quỹ chung sao cho người chơi *cảm* được bong bóng.

## 7. Câu hỏi mở

4 câu hỏi luật đã chốt ngày 2026-11-28. Câu hỏi mới nằm trong báo cáo Cổng 1 (`docs/balance/`).

## 8. Gợi ý khi dùng AI agent cho vai trò này

- Skill phù hợp: `pm-skills:senior-pm` (phân tích rủi ro), `deep-research` (tham khảo cơ chế game khác), `anthropic-skills:xlsx` (bảng quét tham số).
- Agent hỗ trợ Game designer **được** sửa `packages/rules-data/` và chạy `pnpm sim`, **không được** sửa `packages/engine/`.
