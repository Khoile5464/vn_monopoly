# Vai trò: Backend Developer (1 người)

**Một câu:** GĐ1 — bot, simulator, metrics; GĐ2 — server nắm quyền quyết định, cơ sở dữ liệu, hạ tầng.

## 1. Sở hữu

| Giai đoạn | Package |
| --- | --- |
| GĐ1 | `packages/bots` (random, basic), `packages/sim-cli`, `packages/metrics` (đã có bản S0); hỗ trợ engine theo phân công của Tech lead |
| GĐ2 | `apps/server` (Fastify + Socket.IO), Postgres + Drizzle, bot `bidder`, Sentry, deploy server |

## 2. Kỹ năng cần có

- Node.js 24, TypeScript, `worker_threads` (chạy sim song song).
- Thống kê cơ bản để tính 6 chỉ số và Gini đúng; hiểu khoảng tin cậy.
- WebSocket/Socket.IO: rooms, ack, reconnect, heartbeat; timer phía server.
- PostgreSQL, Drizzle migration, thiết kế bảng append-only cho action log.
- Bảo mật cơ bản: validate input bằng Zod, không tin client, rate limit.
- Deploy (Fly.io/Railway), biến môi trường, logging có cấu trúc.

## 3. Nguyên tắc bắt buộc

1. Bot dùng đúng giao diện người chơi: `decide(view, legalActions) → action`. Bot không đọc `GameState`.
2. Mỗi quyết định bot < 50 ms (E3-3).
3. Server: mọi action → Zod → `step` → lưu → phát `viewFor` riêng từng socket. Không broadcast state chung.
4. Lưu ván = `config + seed + actions[]` (append-only). State là dẫn xuất.
5. Metrics tính từ `GameEvent[]`, cùng code cho ván bot và ván thật.

## 4. Được làm

- Thiết kế schema DB, API phòng, định dạng kết quả sim (thống nhất với Game designer).
- Chọn hạ tầng trong phạm vi `tech-stack.md`; đề xuất ADR khi cần đổi.

## 5. Giới hạn

| Không được | Thay vào đó |
| --- | --- |
| Viết luật trong server | Gọi engine |
| Gửi bất kỳ trường nào chứa bid người khác trước `AUCTION_REVEALED` | Test bắt mọi gói tin (E5-2) |
| Chỉnh bot để "khớp số" với báo cáo cũ | Tìm khác biệt luật, ghi test |
| Lưu thông tin cá nhân ngoài mức cần (GĐ2) | Chỉ tên hiển thị + id phiên |

## 6. Story chính

E3-3, E3-4 (GĐ1); E5-1→E5-4, E3-5, E8-2 (GĐ2).

## 7. Gợi ý khi dùng AI agent

- Skill: `backend-developer:backend-developer`, `security-review:security-review`, `deploy:deploy`, `engineering:system-design`.
- Agent BE sửa `packages/bots|sim-cli|metrics`, `apps/server`; không sửa `packages/engine` trừ khi Tech lead giao trong ticket.
