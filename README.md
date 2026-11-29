# Tư Bản (tên tạm)

> Tên tạm để làm khung (2026-11-29). Trước đây gọi là "Cờ Tỷ Phú Địa Tô"; tên chính thức chốt sau, nên tránh chữ "Cờ tỷ phú" / "Monopoly" vì rủi ro thương hiệu.

Game cờ tỷ phú bản web: luật Monopoly + mua lại bắt buộc kiểu Cờ tỷ phú Việt Nam, đấu giá úp, bán tháo khi vỡ nợ.

- Luật và kế hoạch: [`docs/design/game-design.md`](docs/design/game-design.md)
- Vai trò, quy trình, tech stack: [`.agents/`](.agents/README.md) (đọc trước khi làm việc)
- Báo cáo cân bằng: [`docs/balance/`](docs/balance/)
- Sổ tay kiến thức (luồng hệ thống, deploy, lỗi đã gặp): [`docs/learning/kien-thuc-he-thong.md`](docs/learning/kien-thuc-he-thong.md)

## Yêu cầu

- Node.js ≥ 22.12
- pnpm 10 (dùng qua corepack: `corepack pnpm …`, hoặc `corepack enable` một lần để gõ `pnpm`)

## Lệnh

```bash
pnpm install        # cài phụ thuộc
pnpm dev            # mở giao diện thử: http://localhost:5173
pnpm check          # lint + typecheck + test cho mọi package (giống CI)
pnpm e2e            # test giao diện bằng Playwright (lần đầu: pnpm --filter @diato/web exec playwright install chromium)
pnpm test           # chỉ test
pnpm format         # Prettier

# Mô phỏng (xem docs/balance/README.md)
pnpm sim run   --rules v0.1 --players 6 --games 20000
pnpm sim sweep --players 6 --samples 120 --screen 2000 --confirm 20000 --top 5 --out docs/balance/data
pnpm sim skill --rules v0.1 --players 4
```

## Triển khai bản thử nghiệm

Bản MVP là web tĩnh (engine chạy ngay trong trình duyệt), triển khai bằng GitHub Pages qua `.github/workflows/deploy.yml`:

1. Tạo repo trên GitHub, đẩy nhánh `main` lên.
2. Settings → Pages → Build and deployment → Source: **GitHub Actions** (làm một lần).
3. (Tuỳ chọn) Settings → Secrets and variables → Actions → Variables: thêm `FEEDBACK_URL` (ví dụ link Google Form) để nút góp ý trong game mở form đó.
4. Mỗi lần `main` có commit mới và CI xanh, bản mới tự lên `https://<tài-khoản>.github.io/<tên-repo>/`.

## Cấu trúc

| Thư mục | Nội dung |
| --- | --- |
| `packages/rules-data` | `rules.v0_1.json`, `rules.baseline.json`, `board.json`, `cards.json`, JSON Schema. Game designer sửa ở đây. |
| `packages/engine` | Toàn bộ luật. Hàm thuần `step(state, action)`, `legalActions`, `viewFor`, RNG có seed. Không phụ thuộc gì. |
| `packages/bots` | Bot `random`, `basic` (có tham số), `playGame()` chạy ván headless. |
| `packages/metrics` | 6 chỉ số cân bằng + Gini từ nhật ký event. |
| `packages/sim-cli` | CLI mô phỏng song song (`run`, `sweep`, `skill`). |
| `apps/web` | Giao diện thử khối xám (React + Vite + Zustand): chơi chung một máy, có bot. |
| `apps/server` | (Giai đoạn 2) chơi online. |
