# Quy trình làm việc

## 1. Nhịp Scrum (sprint 2 tuần)

| Buổi | Khi | Thời lượng | Chủ trì | Đầu ra |
| --- | --- | --- | --- | --- |
| Sprint planning | Ngày 1 | 2 giờ | PO | Mục tiêu một câu + story cam kết (`templates/sprint-plan.md`) |
| Daily standup | Mỗi ngày | 15 phút / chat | Tech lead | Hôm qua · hôm nay · đang kẹt |
| Backlog refinement | Giữa sprint | 1 giờ | PO | Story sprint sau đạt DoR |
| Playtest | Cuối sprint (từ S1) | 1–2 giờ, ≥ 4 người | Game designer | Phiếu + nhật ký ván vào pipeline chỉ số |
| Sprint review | Ngày cuối | 1 giờ | PO | Demo trên staging, nghiệm thu |
| Retrospective | Sau review | 45 phút | Tech lead | ≤ 3 cải tiến |
| Balance review | Khi có rule change | 30–60 phút | Game designer | Chấp nhận/từ chối + số liệu |
| Status report | Thứ Sáu | viết | PO | `templates/status-report.md` |

Blocker báo **trong ngày** phát hiện. Đổi phạm vi sprint cần PO duyệt và ghi lại.

## 2. Board

`Backlog → Ready → Đang làm → Review → QA → Xong`

- WIP ≤ 2 việc/dev ở "Đang làm".
- Story point: 1, 2, 3, 5, 8, 13. 13 phải tách trước khi vào sprint.
- Từ S3: cam kết 80% velocity TB, 20% cho bug + phát sinh từ playtest.
- Nhãn: `epic:E1`…`E9`, `rule:R-07`, `type:story|bug|rule-change|spike|chore`, `sev:S1|S2|S3`, `area:engine|web|server|sim|bots|design`.

## 3. Definition of Ready

- [ ] Có ID, user story, tiêu chí nghiệm thu kiểm tra được
- [ ] Ghi mã luật R-xx nếu đụng luật
- [ ] Có wireframe nếu đụng UI
- [ ] Đã ước lượng, ≤ 8 điểm
- [ ] Phụ thuộc đã xong hoặc trong cùng sprint

## 4. Definition of Done

- [ ] Merge vào `main` qua PR, ≥ 1 người duyệt (engine: Tech lead duyệt)
- [ ] Mỗi tiêu chí nghiệm thu có test; engine giữ line coverage ≥ 90%
- [ ] Bất biến + golden files qua
- [ ] Chạy trên staging, không lỗi console
- [ ] PO nghiệm thu
- [ ] Tài liệu thiết kế cập nhật nếu hành vi luật đổi

## 5. Git & code

- **Trunk-based.** Nhánh ngắn theo ID: `feat/E1-4-buyout`, `fix/E1-8-distress-floor`, `chore/E8-1-ci`, `rule/R-07-increment-0`.
- **Conventional Commits:** `feat(engine): buyout price per R-07 (E1-4)`.
- PR < ~400 dòng thay đổi; mô tả có: story ID, R-xx, cách test, ảnh chụp nếu UI.
- Tính năng dở để sau feature flag (`config.flags`), không giữ nhánh dài.
- Test luật đặt tên `R-07.buyout.test.ts`, chứa nguyên ví dụ số của tài liệu.
- CI (mọi PR): lint → typecheck → unit/property → golden → build → (từ S3) Playwright. CI đỏ không merge. Mục tiêu < 10 phút.
- Môi trường: preview mỗi PR · staging tự deploy khi merge · production theo release cuối giai đoạn.

## 6. Quy trình thay đổi luật (Rule change)

```
Đề xuất (ai cũng được)        → ticket type:rule-change (templates/rule-change.md)
Game designer chạy sim        → 6 chỉ số trước/sau, ≥ 20.000 ván, đính kèm ticket
Balance review                → PO/GD + Tech lead + QA; ghi quyết định và lý do
Chấp nhận                     → MỘT PR: tăng rules_version + JSON + tài liệu + test + golden files
Từ chối                       → đóng ticket, giữ số liệu để tham khảo
```

- Chỉnh tham số **trong dải test** vẫn là rule change nếu đổi giá trị mặc định trên `main`.
- `rules_version` theo semver: đổi tham số = patch (`0.1.1`), thêm/sửa luật = minor (`0.2.0`).

## 7. Phân loại bug

| Mức | Ví dụ | Xử lý |
| --- | --- | --- |
| S1 | Sai tiền, ván treo, lộ giá úp, mất ván | Sửa ngay trong sprint, chặn release |
| S2 | Sai hiển thị, nút hỏng nhưng còn đường chơi tiếp | Sprint kế |
| S3 | Thẩm mỹ, chính tả | Backlog |

Bug phải có `rules_version + seed + actions` để phát lại (`templates/bug-report.md`).

## 8. RACI (R = làm, A = chịu trách nhiệm cuối, C = được hỏi, I = được báo)

| Hoạt động | PO | GD | TL | FE | BE | QA | UX |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Ưu tiên backlog | A/R | C | C | I | I | I | I |
| Viết/sửa luật, tham số | C | A/R | C | I | I | C | I |
| Chạy sim, báo cáo cân bằng | I | A/R | C | | C | I | |
| Quyết định qua cổng | A | R | C | I | I | R | I |
| Kiến trúc, ADR | C | I | A/R | C | C | I | I |
| `packages/engine` | I | C | A/R | | R (khi giao) | C | |
| Bot, sim-cli, metrics | I | C | C | | A/R | C | |
| `apps/web` | I | C | C | A/R | | C | C |
| `apps/server`, DB | I | | C | C | A/R | C | |
| Wireframe, design system | C | C | I | C | | I | A/R |
| Test plan, phân loại bug | I | C | C | C | C | A/R | |
| Playtest | C | A/R | I | I | I | R | C |
| Nghiệm thu story | A/R | C | I | I | I | C | I |

## 9. Giao tiếp

- Quyết định ghi bằng văn bản: ticket, ADR, tài liệu thiết kế — không chỉ trong chat.
- Câu hỏi luật: tag Game designer trên ticket; trả lời trong 1 ngày làm việc; câu trả lời được đưa vào tài liệu.
