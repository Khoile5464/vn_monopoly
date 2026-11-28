# Sprint 0: review

**Mục tiêu sprint:** Khởi động repo và kiểm luật v0.1 bằng mô phỏng.
**Kết quả:** Repo, CI, engine và simulator xong. **Cổng 1 không qua**, cần Game designer quyết định Rule change.

## Story

| ID | Story | Trạng thái | Ghi chú |
| --- | --- | --- | --- |
| E8-1 | Monorepo + CI lint, typecheck, test | ✅ Xong ở local | `pnpm check` xanh (16/16 task). CI GitHub Actions đã viết, **chưa chạy** vì repo chưa có remote. CODEOWNERS dùng tên tạm |
| E3-1 | Simulator đọc `rules.v0_1.json`, xuất 6 chỉ số | ✅ Xong | `pnpm sim run`; 20.000 ván ≈ 15 giây; xuất JSON + Markdown |
| E3-2 | Quét tham số trong dải test, top 5 | ✅ Xong | `pnpm sim sweep`; báo cáo `docs/balance/2026-11-28-gate1-v0.1.0.md` |
| — | 3 ván chơi thử trên giấy | ⏳ Chưa làm | Việc của Game designer |

## Làm thêm ngoài kế hoạch (do không có `sim.py`, xem ADR-004)

- Engine đủ R-01 → R-14 (trừ R-08, R-09 đã bỏ): 44 test theo mã luật + bất biến fast-check (300 ván ngẫu nhiên), độ phủ dòng 98%.
- Bot `random` và `basic` có tham số; 1.000 ván bot basic không lỗi (E3-3, kế hoạch S2).
- `packages/metrics`: 6 chỉ số + Gini, khoảng tin cậy Wilson 95%.
- `pnpm sim skill`: đo chỉ số 6.

Story E1-1 → E1-9 ở Sprint 1–3 đã có bản chạy được. Những sprint đó chuyển sang rà soát, golden files (E1-10) và nghiệm thu với PO.

## Rủi ro và blocker

- 🔴 **Cổng 1 không qua.** Không sang Giai đoạn 1 cho đến khi chọn được Rule change (RC-1 → RC-6 trong báo cáo).
- 🟡 Chưa có remote GitHub, nên CI chưa được kiểm thật.
- 🟡 Kết quả phụ thuộc bot heuristic; cần playtest để xác nhận.
