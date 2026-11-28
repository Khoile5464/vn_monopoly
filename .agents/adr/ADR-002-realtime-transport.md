# ADR-002: Chọn Socket.IO (không dùng Colyseus) cho server online

**Status:** Proposed — chốt trước Sprint 5
**Date:** 2026-11-28
**Deciders:** Tech lead, Backend dev, PO

## Context

- Tài liệu v0.1 để ngỏ "Colyseus hoặc Socket.IO".
- Server nắm quyền quyết định (E5-2), client chỉ nhận `viewFor` của mình. Không gói tin nào chứa giá người khác trước khi lật.
- Cần: phòng 3–6 người theo mã mời (E5-1), vào lại trong 120 s (E5-3), đồng hồ đấu giá server-side (E5-4).
- State gốc đã do engine quản lý (ADR-001).

## Options Considered

### A: Socket.IO + engine tự quản state (đề xuất)
| Dimension | Assessment |
| --- | --- |
| Complexity | Thấp–trung bình: tự viết room manager (~vài trăm dòng) |
| Cost | Thấp |
| Scalability | Đủ cho v0.1 (một instance); scale ngang cần Redis adapter sau |
| Team familiarity | Cao |

**Pros:** gửi `viewFor(state, playerId)` riêng từng socket — đơn giản, dễ test việc không lộ giá; có rooms, ack, auto-reconnect phía client. **Cons:** tự làm matchmaking/reconnect token/timer.

### B: Colyseus
| Dimension | Assessment |
| --- | --- |
| Complexity | Trung bình–cao: phải ánh xạ `GameState` sang Colyseus Schema |
| Cost | Thấp |
| Scalability | Có sẵn presence/matchmaker |
| Team familiarity | Thấp–trung bình |

**Pros:** room lifecycle, reconnection, matchmaking có sẵn. **Cons:** state sync tự động nhân đôi nguồn state; lọc theo người chơi phải cấu hình cẩn thận — rủi ro lộ giá úp (S1); khó giữ định dạng event log chung.

### C: `ws` thuần
**Pros:** nhẹ nhất. **Cons:** tự làm reconnect, heartbeat, rooms — tốn công không cần thiết.

## Decision (đề xuất)

Chọn **A**. Server: Fastify (HTTP: tạo phòng, lấy mã mời) + Socket.IO (gameplay). Mỗi action từ client → validate bằng Zod → `step` → lưu action vào Postgres (append-only) → phát `viewFor` + events đã lọc cho từng người.

## Consequences

- Dễ: kiểm E5-2 bằng test "chụp mọi gói tin gửi đi, assert không có bid người khác".
- Khó: tự viết timer đấu giá bền khi server restart → lưu `deadline` trong `Auction`, khi khởi động lại tính lại timer.
- Xem lại khi: > 1 instance server hoặc > 500 phòng đồng thời.

## Action Items

1. [ ] S4: spike 1 ngày — dựng phòng 3 tab với Socket.IO, đo độ trễ.
2. [ ] S5: chốt ADR (Accepted), dựng `apps/server`.
