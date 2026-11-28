# .agents — Hệ thống vận hành dự án Cờ Tỷ Phú Địa Tô

Thư mục này là **điểm bắt đầu cho mọi thành viên và mọi AI agent**. Đọc theo thứ tự:

1. [`project-brief.md`](project-brief.md) — game là gì, luật v0.1 tóm tắt, cổng nghiệm thu, lộ trình.
2. [`tech-stack.md`](tech-stack.md) — công nghệ, cấu trúc repo, quy tắc phụ thuộc.
3. [`workflow.md`](workflow.md) — Scrum, board, DoR/DoD, git, quy trình đổi luật, phân loại bug, RACI.
4. `roles/<vai-trò>.md` — trách nhiệm, kỹ năng, được làm, giới hạn của vai trò bạn.
5. [`glossary.md`](glossary.md) — thuật ngữ Việt ↔ tên trong code.

Bản chính của luật: [`docs/design/game-design.md`](../docs/design/game-design.md). Báo cáo cân bằng: [`docs/balance/`](../docs/balance/). Khi file này và tài liệu thiết kế mâu thuẫn, **tài liệu thiết kế thắng** về luật; `.agents/` thắng về quy trình và kỹ thuật.

## Vai trò

| Vai trò | Người | File |
| --- | --- | --- |
| Product Owner | Khôi | [`roles/product-owner.md`](roles/product-owner.md) |
| Game Designer | Khôi | [`roles/game-designer.md`](roles/game-designer.md) |
| Tech Lead / Scrum Master | chưa chỉ định | [`roles/tech-lead.md`](roles/tech-lead.md) |
| Frontend Dev ×2 | chưa chỉ định | [`roles/frontend-dev.md`](roles/frontend-dev.md) |
| Backend Dev | chưa chỉ định | [`roles/backend-dev.md`](roles/backend-dev.md) |
| QA | chưa chỉ định | [`roles/qa.md`](roles/qa.md) |
| UI/UX Designer | chưa chỉ định | [`roles/ui-ux-designer.md`](roles/ui-ux-designer.md) |

## Quyết định kiến trúc (ADR)

| ADR | Nội dung | Trạng thái |
| --- | --- | --- |
| [ADR-001](adr/ADR-001-shared-pure-engine.md) | Một engine TS thuần dùng chung 4 nơi | Accepted |
| [ADR-002](adr/ADR-002-realtime-transport.md) | Socket.IO thay Colyseus cho online | Proposed (chốt trước S5) |
| [ADR-003](adr/ADR-003-balance-source-of-truth.md) | `sim.py` là nguồn sự thật cân bằng tới Cổng 2 | Superseded |
| [ADR-004](adr/ADR-004-ts-simulator-from-sprint-0.md) | Simulator TS trên chính engine từ Sprint 0 | Accepted |

ADR mới: copy định dạng ADR-001, đánh số tiếp, thêm dòng vào bảng trên.

## Template

`templates/` — user story, rule change, bug report, phiếu playtest, sprint plan, status report.

## Quy tắc cho AI agent làm việc trong repo này

1. Xác định mình đang đóng **vai trò nào**, đọc file vai trò đó, chỉ sửa trong phạm vi "Sở hữu" / "Được làm".
2. Mọi việc gắn với một **ID story** (`E1-4`) và, nếu đụng luật, một **mã luật** (`R-07`).
3. Không bao giờ hard-code con số luật; không đưa side effect vào `packages/engine`.
4. Không đổi luật. Nếu thấy luật mơ hồ hoặc mâu thuẫn: dừng, ghi câu hỏi cho Game designer.
5. Trước khi báo xong: chạy lint, typecheck, test của package đã sửa; nêu rõ cái gì chưa kiểm.
6. Không commit secrets, không push lên `main` trực tiếp.

## Bảo trì thư mục này

- Chủ sở hữu: Tech lead (kỹ thuật, quy trình) và PO (vai trò, phạm vi).
- Cập nhật trong retrospective nếu quy trình thay đổi; mỗi thay đổi đi qua PR như code.
