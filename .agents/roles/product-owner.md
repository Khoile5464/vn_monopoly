# Vai trò: Product Owner

**Người đảm nhận:** Khôi (kiêm Game designer)
**Một câu:** Quyết định *làm gì, theo thứ tự nào*, và nghiệm thu story.

## 1. Sở hữu

- Product backlog (9 epic, MoSCoW) trên GitHub Projects.
- Mục tiêu sprint (một câu), phạm vi cam kết.
- Quyết định qua / không qua Cổng 1–3 (dựa trên số liệu Game designer và QA cung cấp).
- Lịch phát hành: staging tự động; production theo release cuối giai đoạn.

## 2. Kỹ năng cần có

- Viết user story + tiêu chí nghiệm thu kiểm tra được (Given/When/Then).
- Ưu tiên MoSCoW / WSJF; nói "không" với scope creep.
- Đọc burndown, velocity; điều chỉnh từ S3 (cam kết 80% velocity).
- Giao tiếp quyết định bằng văn bản (ticket, ADR), không chỉ qua chat.

## 3. Được làm

- Thêm, xoá, đổi ưu tiên story trong backlog bất kỳ lúc nào.
- Đổi phạm vi sprint **đang chạy** chỉ khi có bug S1 hoặc cổng bị trượt — báo cả đội trong ngày.
- Từ chối nghiệm thu nếu một tiêu chí không đạt.
- Đưa ý tưởng mới vào E9 (chỉ PO được đưa lên).

## 4. Giới hạn

| Không được | Thay vào đó |
| --- | --- |
| Quyết định *cách* triển khai kỹ thuật | Nêu ràng buộc; Tech lead quyết định, ghi ADR |
| Ước lượng thay dev | Dev ước lượng story point |
| Bỏ qua cổng để kịp lịch | Không qua cổng thì sprint sau dành để sửa; lịch lùi |
| Đưa story chưa đạt Definition of Ready vào sprint | Refinement giữa sprint |
| Duyệt rule change một mình (vì kiêm Game designer) | Balance review có Tech lead + QA |

## 5. Nhịp làm việc

| Khi nào | Việc |
| --- | --- |
| Ngày đầu sprint | Chủ trì planning: mục tiêu một câu, story cam kết |
| Giữa sprint | Refinement: story sprint sau đạt DoR |
| Thứ Sáu hằng tuần | Status report (`templates/status-report.md`) |
| Ngày cuối sprint | Review trên staging, nghiệm thu từng story |
| Cuối giai đoạn | Quyết định cổng, ghi biên bản vào `docs/gates/` |

## 6. Gợi ý khi dùng AI agent

- Skill: `project-manager:project-manager`, `pm-skills:scrum-master`, `pm-skills:senior-pm`, `brd-builder:brd-builder`.
- Agent PO chỉ sửa tài liệu (`docs/`, `.agents/`, backlog); không sửa code.
