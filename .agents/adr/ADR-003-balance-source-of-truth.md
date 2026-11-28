# ADR-003: Nguồn sự thật cho số liệu cân bằng — `sim.py` trước, `sim-cli` sau Cổng 2

**Status:** Superseded bởi ADR-004 (2026-11-28): `sim.py` không tồn tại
**Date:** 2026-11-28
**Deciders:** Game designer, Tech lead

## Context

- 288.000 ván mô phỏng hiện có đến từ `sim.py` (Python). Cổng 1 (cuối S0) đo bằng `sim.py`.
- Engine TS có ở S1–S4. Cổng 2 yêu cầu `sim-cli` khớp `sim.py` trong ±1,5 điểm % cho 6 chỉ số.
- Duy trì hai simulator lâu dài sẽ tốn công và dễ lệch.

## Decision

| Giai đoạn | Nguồn sự thật | Vai trò còn lại |
| --- | --- | --- |
| S0 → trước Cổng 2 | `tools/sim-py/sim.py` | Engine TS được đối chiếu với `sim.py` |
| Sau Cổng 2 | `packages/sim-cli` (engine TS) | `sim.py` đóng băng, chỉ để tham khảo |

- Cả hai đọc cùng `rules.v0_1.json` và `board.json`.
- Cả hai xuất cùng schema kết quả: `{ rulesVersion, configHash, games, metrics: {m1..m6, gini}, seedRange }`.
- `metrics` tính từ event log, không từ biến nội bộ của simulator.

## Consequences

- Game designer không bị chặn bởi tiến độ engine trong S0–S2.
- Sau Cổng 2 mọi đề xuất đổi luật chạy trên `sim-cli` → không phải port luật sang Python nữa.
- Nếu lệch > 1,5 điểm %: tìm khác biệt luật (không chỉnh số cho khớp). Mỗi khác biệt tìm được ghi thành test.

## Action Items

1. [ ] S0: đưa `sim.py` vào `tools/sim-py`, đọc tham số từ JSON (E3-1).
2. [ ] S0: thống nhất schema kết quả JSON.
3. [ ] S4: báo cáo đối chiếu (E3-4).
