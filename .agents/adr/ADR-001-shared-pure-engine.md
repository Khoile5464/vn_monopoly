# ADR-001: Một engine TypeScript thuần dùng chung cho web, server, bot và simulator

**Status:** Accepted (theo tài liệu thiết kế v0.1)
**Date:** 2026-11-28
**Deciders:** Product Owner (Khôi), Tech lead

## Context

- Luật là sản phẩm: mọi con số phải đổi được qua cấu hình, kiểm được bằng mô phỏng (nguyên tắc #2, #4).
- Cổng 2 yêu cầu engine TS cho cùng chỉ số với simulator Python trong ±1,5 điểm %.
- Đấu giá úp có thông tin ẩn; lộ giá là bug S1.
- Cần tái hiện bug và xem lại ván (E4-1).

## Decision

Toàn bộ luật nằm trong `packages/engine` với hợp đồng:

```ts
createGame(config: RulesConfig, seed: string, seats: SeatSetup[]): GameState
step(state: GameState, action: Action): { state: GameState; events: GameEvent[] } // hoặc lỗi có mã
legalActions(state: GameState, playerId: PlayerId): LegalAction[]
viewFor(state: GameState, playerId: PlayerId | "spectator"): PlayerView
```

- Hàm thuần, bất biến (trả state mới), RNG xoshiro128** có seed, `rngState` nằm trong `GameState`.
- Ván = `config + seed + actions[]`. Phát lại luôn ra cùng state cuối.
- Client và bot chỉ nhận `PlayerView`, không bao giờ nhận `GameState`.
- `LegalAction` có thể kèm `disabledReason` (phục vụ E2-4 "Thiếu 120 để mua lại").

## Options Considered

### A: Engine thuần dùng chung (chọn)
| Dimension | Assessment |
| --- | --- |
| Complexity | Trung bình — phải kỷ luật về tính thuần |
| Cost | Thấp |
| Scalability | Tốt — server chỉ cần gọi `step` |
| Team familiarity | Cao (TS) |

**Pros:** một nguồn luật; test theo R-xx; golden files; bot/sim dùng chung. **Cons:** cần lint chặn side effect; state lớn phải copy cẩn thận để sim nhanh.

### B: Luật viết riêng ở client và server
**Cons:** hai nguồn luật lệch nhau, không đối chiếu sim được. Loại.

### C: Dùng framework game (boardgame.io)
**Pros:** có sẵn phase/turn/secret state. **Cons:** khó kiểm soát định dạng log, ràng buộc kiến trúc online, khó đạt hiệu năng sim hàng chục nghìn ván. Loại.

## Consequences

- Dễ: test, phát lại, đổi luật bằng config, bot, chuyển từ local sang online.
- Khó: hiệu năng sim (cần đo ở S2: mục tiêu ≥ 200 ván/giây/core với bot `basic`).
- Cần xem lại: nếu sim quá chậm, cho phép engine có đường "mutable fast path" nội bộ, nhưng API công khai giữ nguyên.

## Action Items

1. [ ] S0: khung `packages/engine`, ESLint chặn global không thuần.
2. [ ] S1: `createGame`, `step`, `legalActions`, `viewFor` cho R-01→R-06.
3. [ ] S1: khung golden files + bất biến fast-check (E1-10).
4. [ ] S2: benchmark tốc độ sim.
