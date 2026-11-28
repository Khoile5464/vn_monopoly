# ADR-004: Simulator viết bằng TypeScript trên chính engine ngay từ Sprint 0

**Status:** Accepted (thay ADR-003)
**Date:** 2026-11-28
**Deciders:** Game designer (Khôi), Tech lead (Claude, tạm thời)

## Context

- ADR-003 giả định đã có `sim.py` (Python) làm nguồn số liệu cân bằng. File này không có trong dự án.
- Game designer giao cho đội kỹ thuật tự viết simulator, chỉ hỏi lại khi cần thông tin.
- Nếu viết một simulator Python mới, luật sẽ phải viết hai lần (Python rồi TS) và đối chiếu ở Cổng 2. Đó là công sức bỏ đi.

## Decision

- Viết `packages/engine` đủ R-01 → R-14 ngay ở Sprint 0, theo đúng hợp đồng ADR-001 (`step`, `legalActions`, `viewFor`).
- `packages/sim-cli` chạy engine headless song song (`worker_threads`) với bot trong `packages/bots`, tính chỉ số bằng `packages/metrics`.
- Mốc so sánh "luật cũ" chạy lại trên cùng engine bằng `rules.baseline.json` (mua lại cố định ×2, từ chối thì đất vẫn trống).
- Cổng 2 đổi nghĩa: báo cáo cân bằng chạy lại trên engine cuối MVP không lệch quá ±1,5 điểm % so với báo cáo Cổng 1, trừ khi có thay đổi luật đã ghi nhận.

## Consequences

- Một nguồn luật duy nhất; Sprint 1–2 chuyển sang làm cứng engine (golden files, 10.000 ván bất biến) thay vì viết từ đầu.
- Story E1-1 → E1-9 đã có bản chạy được từ S0. Sprint 1 vẫn giữ các story này để rà soát, bổ sung test và nghiệm thu với PO.
- Mốc luật cũ chạy trên engine mới ra lệch thứ tự đi 1,48 ở bàn 6 người, **trùng với số cũ trong tài liệu**. Đây là bằng chứng gián tiếp rằng engine và bot tái hiện được simulator cũ.
- Mất khả năng so sánh trực tiếp với 288.000 ván cũ. Chấp nhận được, vì số cũ không còn nguồn để kiểm lại.
