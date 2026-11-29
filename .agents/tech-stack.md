# Tech stack — Cờ Tỷ Phú Địa Tô

> Nguồn gốc: phần "Kiến trúc kỹ thuật" trong tài liệu thiết kế v0.1, được chốt chi tiết thêm ở đây.
> Quyết định lớn có ADR riêng trong `adr/`. Đổi một dòng trong file này = mở ADR mới hoặc cập nhật ADR cũ.
> Phiên bản cụ thể khoá trong `pnpm-lock.yaml` / `.nvmrc` / `uv.lock` ở Sprint 0. Bảng dưới ghi **major version** mục tiêu.

## 1. Tổng quan

| Lớp | Công nghệ | Major mục tiêu | Giai đoạn | Chủ sở hữu |
| --- | --- | --- | --- | --- |
| Ngôn ngữ chính | TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`) | 5.9 (typescript-eslint chưa hỗ trợ TS 7) | S0 | Tech lead |
| Runtime | Node.js LTS | 22 (máy dev hiện tại; lên 24 khi tiện) | S0 | Tech lead |
| Package manager | pnpm workspaces | 10 | S0 | Tech lead |
| Build orchestration | Turborepo (cache local + remote cache sau) | 2 | S0 | Tech lead |
| Lint / format | ESLint (flat config) + typescript-eslint + Prettier | 9 / 8 / 3 | S0 | Tech lead |
| Bundle CLI | esbuild | 0.28 | S0 | Tech lead |
| Engine | `packages/engine` — TS thuần, **0 dependency runtime** | — | S1 | Tech lead |
| Dữ liệu luật | `packages/rules-data` — `rules.v0_1.json`, `board.json`, `cards.json` + JSON Schema | — | S0 | Game designer |
| Validate dữ liệu luật | Kiểm bằng tay trong engine (`parseRules/parseBoard/parseCards`) + `rules.schema.json` cho editor | — | S0 | Tech lead |
| Validate biên online | Zod (chỉ ở server, **không** trong engine) | — | S5 | Backend dev |
| Bot | `packages/bots` — TS, chỉ phụ thuộc `engine`; `random`, `basic` (có tham số), `playGame()` | — | S0 | Backend dev |
| Simulator | `packages/sim-cli` — Node CLI, `worker_threads`; lệnh `run`, `sweep`, `skill` (ADR-004) | — | S0 | Backend dev |
| Metrics | `packages/metrics` — 6 chỉ số + Gini từ event log, KTC 95% (Wilson), dùng chung cho bot và ván thật | — | S0 | Backend dev |
| Web app | React + Vite + Zustand, bàn cờ SVG + CSS | 19 / 7 / 5 | S3 | Frontend |
| Routing web | React Router (hoặc TanStack Router — FE chọn ở S3, ghi ADR) | — | S3 | Frontend |
| Style | CSS Modules + CSS variables (design tokens) ở GĐ1–2; Tailwind chỉ cân nhắc ở GĐ3 qua ADR | — | S3 | Frontend / UI-UX |
| Realtime server | Node + **Socket.IO** (xem ADR-002) | 4 | S5 | Backend dev |
| HTTP API (phòng, tài khoản) | Fastify | 5 | S5 | Backend dev |
| Cơ sở dữ liệu | PostgreSQL + Drizzle ORM + drizzle-kit migration | 16+ | S5 | Backend dev |
| Unit / property test | Vitest + fast-check | 3+ / 4 | S1 | Mọi dev |
| CI | GitHub Actions (lint, typecheck, test, golden, build; < 10 phút) | — | S0 | Tech lead |
| Triển khai web MVP | GitHub Pages qua GitHub Actions (`deploy.yml`, sau khi CI xanh) — D-001 | — | S0+ | Tech lead |
| E2E | Playwright (`apps/web/e2e`): ván toàn bot, đấu giá không lộ giá, lưu/tiếp tục, luật + góp ý | 1.56 | S0+ | Frontend + QA |
| Hosting server | Fly.io hoặc Railway (cần WebSocket bền) | — | S5 | Backend dev |
| Postgres hosted | Neon hoặc Supabase | — | S5 | Backend dev |
| Theo dõi lỗi | Sentry (gắn `seed` + `rulesVersion` + `actionIndex` vào mọi lỗi) | — | S6 | Backend dev |
| Quản lý task | GitHub Projects (mặc định, cùng repo) — ID ticket = ID story (`E1-4`) | — | S0 | PO |
| Thiết kế | Figma (wireframe từ S3, design system ở S8) | — | S3 | UI/UX |

## 2. Cấu trúc repo

```
/
├─ apps/
│  ├─ web/                 React + Vite. Chỉ hiển thị viewFor + gửi action. KHÔNG chứa luật.
│  └─ server/              (GĐ2) Socket.IO + Fastify. Chạy engine, giữ state gốc.
├─ packages/
│  ├─ engine/              step(), legalActions(), viewFor(), RNG có seed. 0 deps.
│  ├─ rules-data/          rules.*.json, board.json, cards.json, JSON Schema.
│  ├─ bots/                random, basic, bidder. decide(view, legal) → action.
│  ├─ metrics/             6 chỉ số cân bằng + Gini từ GameEvent[].
│  ├─ sim-cli/             chạy N ván headless, xuất JSON + bảng tóm tắt.
│  └─ test-fixtures/       (S1) golden files (seed + config + actions + final state hash).
├─ docs/
│  ├─ design/              tài liệu thiết kế game (bản chính).
│  └─ balance/             báo cáo cân bằng + dữ liệu mô phỏng (data/*.json).
├─ .agents/                tài liệu vận hành cho từng vai trò (thư mục này).
├─ .github/workflows/      CI.
├─ turbo.json, pnpm-workspace.yaml, tsconfig.base.json, eslint.config.js
```

## 3. Quy tắc phụ thuộc (CI chặn nếu vi phạm)

```
apps/web    ──► engine, bots, rules-data, metrics
apps/server ──► engine, bots, rules-data, metrics
sim-cli     ──► engine, bots, rules-data, metrics
bots        ──► engine
metrics     ──► engine (chỉ types GameEvent)
engine      ──► (không gì cả)
```

- `engine` cấm dùng: `Math.random`, `Date`, `performance.now`, `setTimeout`, `fetch`, `process`, mọi I/O. Kiểm bằng ESLint `no-restricted-globals` + `no-restricted-imports`.
- Tiền luôn là **số nguyên** (đơn vị = 1). Không dùng số thực cho tiền; phép làm tròn theo `money_unit` viết một chỗ duy nhất (`roundDown(amount, unit)`).
- Cấu hình luật đọc từ JSON, truyền vào `createGame(config, seed)`. Không có hằng số luật trong code (nguyên tắc thiết kế #4).

## 4. Vì sao chọn như vậy (tóm tắt — chi tiết trong ADR)

| Quyết định | Lý do | ADR |
| --- | --- | --- |
| Một engine TS thuần dùng chung 4 nơi | Một nguồn luật duy nhất; phát lại được; bot/sim/ván thật cùng log | ADR-001 |
| Socket.IO thay vì Colyseus | Engine đã giữ state + `viewFor` lọc theo người; Colyseus Schema sync sẽ nhân đôi state và khó đảm bảo không lộ giá úp | ADR-002 |
| Simulator TS trên chính engine từ S0 | `sim.py` không có; một nguồn luật duy nhất | ADR-004 |
| Zustand | Store nhỏ, chỉ giữ `view` + UI state; không cần Redux | — |
| SVG cho bàn cờ | 40 ô cố định, cần click/hover/focus từng ô, dễ làm a11y; Canvas/Pixi không cần ở MVP | — |
| Drizzle | Schema TS, migration SQL rõ ràng, nhẹ hơn Prisma, chạy tốt trên serverless Postgres | — |

## 5. Những thứ KHÔNG dùng ở v0.1 (tránh phình phạm vi)

- Không game engine đồ hoạ (Phaser, Pixi, Unity). Xem lại ở GĐ3 nếu E7-3 cần.
- Không Redux, không GraphQL, không microservices, không Kubernetes.
- Không native mobile app. Mobile = web responsive (E7-5) ở GĐ3.
- Không AI/LLM trong gameplay.
