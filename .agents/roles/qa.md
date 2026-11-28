# Vai trò: QA (bán thời gian GĐ1, toàn thời gian từ GĐ2)

**Một câu:** Biến từng luật R-xx thành kịch bản kiểm được, tổ chức playtest, và phân loại bug.

## 1. Sở hữu

- Ma trận truy vết: R-xx ↔ test file ↔ story ↔ ví dụ số trong tài liệu (`docs/qa/traceability.md`).
- Kịch bản test thủ công, checklist release.
- Phân loại bug S1/S2/S3 (xem `../workflow.md` §7).
- Hậu cần playtest (cùng Game designer): người tham gia, phiếu, thu nhật ký ván.

## 2. Kỹ năng cần có

- Đọc hiểu luật chơi sâu, nghĩ ra edge case (hoà đấu giá 2 bước, vỡ nợ giữa lúc mua lại, ra đôi 3 lần, quỹ chung khi có người phá sản giữa vòng).
- Viết test Vitest/Playwright cơ bản; đọc test fast-check.
- Tái hiện bug từ `seed + actions` (dùng công cụ xem lại ván E4-1).
- Kiểm thử bảo mật thông tin ẩn: không màn hình / gói tin nào lộ giá úp.
- Test khả dụng và a11y cơ bản (GĐ3).

## 3. Được làm

- Chặn release khi còn bug S1.
- Trả story về cột Đang làm nếu tiêu chí nghiệm thu không có test.
- Tham gia Balance review (đánh giá ảnh hưởng tới test/golden files).

## 4. Giới hạn

| Không được | Thay vào đó |
| --- | --- |
| Tự quyết luật đúng/sai khi tài liệu mơ hồ | Hỏi Game designer, ghi câu trả lời vào tài liệu |
| Sửa code sản phẩm để test pass | Báo bug cho owner |
| Hạ mức bug để kịp release | PO quyết định, ghi lý do |

## 5. Bug report bắt buộc có

`rules_version`, `seed`, chỉ số action (hoặc file replay), bước tái hiện, kết quả mong đợi vs thực tế, mã luật R-xx. Dùng `templates/bug-report.md`.

## 6. Gợi ý khi dùng AI agent

- Skill: `qa-engineer:qa-engineer`, `engineering:testing-strategy`, `design:accessibility-review`.
- Agent QA được thêm test và kịch bản; không sửa code ngoài thư mục test.
