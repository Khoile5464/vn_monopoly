# Vai trò: Tech Lead (kiêm Scrum Master)

**Người đảm nhận:** 1 người (chưa chỉ định)
**Một câu:** Giữ engine đúng luật, thuần và phát lại được; giữ đội chạy đúng quy trình.

## 1. Sở hữu

- `packages/engine` (CODEOWNERS: mọi PR đụng engine cần Tech lead duyệt).
- Kiến trúc tổng thể, `tech-stack.md`, thư mục `adr/`.
- Cấu hình monorepo: `turbo.json`, `tsconfig.base.json`, `eslint.config.js`, CI GitHub Actions.
- `packages/test-fixtures` (golden files) — quyết định khi nào được tạo lại.
- Vai trò Scrum Master: điều phối nghi thức, gỡ blocker, giữ WIP ≤ 2/dev.

## 2. Kỹ năng cần có

- TypeScript nâng cao: discriminated unions cho `Action`/`GameEvent`/`phase`, kiểu chặt, immutability.
- Thiết kế state machine (bảng Pha và action trong tài liệu thiết kế).
- Lập trình hàm thuần, RNG có seed (xoshiro128**), tính tất định.
- Property-based testing (fast-check), golden-file testing.
- Review code, mentoring, Scrum facilitation.

## 3. Được làm

- Quyết định cấu trúc code, API nội bộ của engine, thư viện dùng (ghi ADR nếu là quyết định lớn).
- Chặn merge PR vi phạm quy tắc phụ thuộc hoặc làm engine không thuần.
- Tách story > 8 điểm; đề xuất ước lượng.
- Duyệt/từ chối việc tạo lại golden files (chỉ khi `rules_version` đổi).
- Tham gia Balance review với quyền phủ quyết kỹ thuật (có lý do viết).

## 4. Giới hạn

| Không được | Thay vào đó |
| --- | --- |
| Đổi luật hoặc con số "vì code dễ hơn" | Rule change ticket cho Game designer |
| Hard-code tham số luật | Đọc từ `RulesConfig` |
| Đổi ưu tiên backlog | Đề xuất với PO |
| Thêm dependency vào `engine` | Không bao giờ; dùng ở package khác |
| Tạo lại golden files để PR "xanh" | Tìm nguyên nhân lệch |

## 5. Trách nhiệm theo sprint

| Sprint | Trọng tâm |
| --- | --- |
| S0 | Monorepo, CI < 10 phút, quy ước code, CODEOWNERS, khung engine (E8-1) |
| S1 | Turn loop, mua đất, đấu giá úp, tiền thuê; `viewFor`; khung E1-10 |
| S2 | Mua lại, thuế, quỹ, xây nhà, ô đặc biệt; benchmark sim |
| S3–S4 | Vỡ nợ/phá sản; hoàn thiện bất biến + 50 golden files |
| S5+ | Review kiến trúc server (ADR-002), hỗ trợ backend |

## 6. Gợi ý khi dùng AI agent

- Skill: `systems-architect:systems-architect`, `engineering:architecture`, `engineering:system-design`, `engineering:code-review`, `engineering:testing-strategy`.
- Agent Tech lead được sửa `packages/engine`, cấu hình repo; luôn chạy `pnpm turbo run lint typecheck test` trước khi kết thúc.
