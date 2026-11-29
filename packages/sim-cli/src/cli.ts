// diato-sim: chạy hàng nghìn ván headless song song, xuất 6 chỉ số cân bằng (E3-1, E3-2).
//
//   pnpm sim run   --rules v0.1 --players 6 --games 20000
//   pnpm sim sweep --players 6 --samples 120 --screen 2000 --confirm 20000 --top 5
//   pnpm sim skill --rules v0.1 --players 4 --screen 2000 --confirm 20000
//
// Tham số chung: --seed <chuỗi>  --workers <n>  --out <thư mục>  --set khoá=giá_trị (lặp được)  --quiet
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { join, resolve } from 'node:path';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { basicBot, playGame, strategyGrid } from '@diato/bots';
import type { BasicParams, Bot } from '@diato/bots';
import { Rng, parseBoard, parseCards, parseRules } from '@diato/engine';
import type { CardsDef, RulesConfig } from '@diato/engine';
import { aggregate, checkGate1, createCollector, targetsFor, wilson } from '@diato/metrics';
import type { BalanceMetrics, GameSummary, GateCheck } from '@diato/metrics';
import { cardsDataFor, defaultBoard, rulesPresets } from '@diato/rules-data';

// ---------------------------------------------------------------------------------
// Worker
// ---------------------------------------------------------------------------------

interface Job {
  rules: RulesConfig;
  seed: string;
  from: number;
  to: number;
  /** Tham số bot cho từng vị trí trong mảng bot (không phải ghế; ghế do engine bốc thăm). */
  bots: Array<Partial<BasicParams>>;
}

interface JobResult {
  summaries: GameSummary[];
  /** Chỉ số bot (vị trí trong mảng) của người thắng mỗi ván. */
  winnerBots: number[];
}

const board = parseBoard(defaultBoard);
const cardsCache = new Map<string, CardsDef>();
/** Bộ thẻ theo `cards_file` của bộ luật (mỗi file đọc một lần). */
function cardsFor(rules: RulesConfig): CardsDef {
  let c = cardsCache.get(rules.cards_file);
  if (!c) cardsCache.set(rules.cards_file, (c = parseCards(cardsDataFor(rules))));
  return c;
}

function runJob(job: Job): JobResult {
  const summaries: GameSummary[] = [];
  const winnerBots: number[] = [];
  for (let i = job.from; i < job.to; i++) {
    const bots: Bot[] = job.bots.map((p) => basicBot(p));
    const c = createCollector();
    playGame({
      config: job.rules,
      board,
      cards: cardsFor(job.rules),
      seed: `${job.seed}:${i}`,
      bots,
      onEvent: (e) => c.onEvent(e),
    });
    const s = c.finish();
    summaries.push(s);
    winnerBots.push(Number(s.winnerId.slice(1)));
  }
  return { summaries, winnerBots };
}

if (!isMainThread) {
  parentPort!.postMessage(runJob(workerData as Job));
}

// ---------------------------------------------------------------------------------
// Pool
// ---------------------------------------------------------------------------------

let WORKERS = Math.max(1, availableParallelism() - 1);
let QUIET = false;
const log = (msg: string) => {
  if (!QUIET) process.stderr.write(msg + '\n');
};

async function simulate(
  rules: RulesConfig,
  players: number,
  games: number,
  seed: string,
  bots?: Array<Partial<BasicParams>>,
): Promise<JobResult> {
  const botSpec = bots ?? Array.from({ length: players }, () => ({}));
  const chunk = Math.ceil(games / WORKERS);
  const jobs: Job[] = [];
  for (let from = 0; from < games; from += chunk) {
    jobs.push({ rules, seed, from, to: Math.min(games, from + chunk), bots: botSpec });
  }
  const self = new URL(import.meta.url);
  const results = await Promise.all(
    jobs.map(
      (job) =>
        new Promise<JobResult>((res, rej) => {
          const w = new Worker(self, { workerData: job });
          w.once('message', res);
          w.once('error', rej);
        }),
    ),
  );
  return {
    summaries: results.flatMap((r) => r.summaries),
    winnerBots: results.flatMap((r) => r.winnerBots),
  };
}

// ---------------------------------------------------------------------------------
// Đọc tham số
// ---------------------------------------------------------------------------------

type Args = Record<string, string | string[] | true>;

function parseArgs(argv: string[]): { cmd: string; args: Args } {
  const [cmd = 'help', ...rest] = argv;
  const args: Args = {};
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i]!;
    if (!a.startsWith('--')) continue;
    const key = a.slice(2);
    const next = rest[i + 1];
    const val: string | true = next !== undefined && !next.startsWith('--') ? (i++, next) : true;
    if (key === 'set' || key === 'bot') {
      const list = (args[key] as string[] | undefined) ?? [];
      list.push(String(val));
      args[key] = list;
    } else args[key] = val;
  }
  return { cmd, args };
}

const num = (a: Args, k: string, d: number) => (typeof a[k] === 'string' ? Number(a[k]) : d);
const str = (a: Args, k: string, d: string) => (typeof a[k] === 'string' ? (a[k] as string) : d);

function loadRules(nameOrPath: string, overrides: Record<string, unknown> = {}): RulesConfig {
  const raw = rulesPresets[nameOrPath] ?? JSON.parse(readFileSync(resolve(nameOrPath), 'utf8'));
  return parseRules({ ...(raw as object), ...overrides });
}

function parseSets(a: Args, key: 'set' | 'bot' = 'set'): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const kv of (a[key] as string[] | undefined) ?? []) {
    const [k, v] = kv.split('=');
    if (!k || v === undefined) throw new Error(`--set cần dạng khoá=giá_trị, nhận "${kv}"`);
    out[k] = v === 'true' ? true : v === 'false' ? false : isNaN(Number(v)) ? v : Number(v);
  }
  return out;
}

// ---------------------------------------------------------------------------------
// Báo cáo
// ---------------------------------------------------------------------------------

const pct = (x: number) => `${(x * 100).toFixed(1)}%`;

function metricsTable(m: BalanceMetrics, g: GateCheck): string {
  const t = targetsFor(m.players);
  const ok = (b: boolean) => (b ? '✅' : '❌');
  const s1 = m.m1_seatBias.firstOverLast;
  const r2 = m.m2_earlyLandLeader.winRate;
  const r3 = m.m3_firstMonopoly.winRate;
  return [
    `| # | Chỉ số | Kết quả (KTC 95%) | Mục tiêu | Đạt |`,
    `| --- | --- | --- | --- | --- |`,
    `| 1 | Lệch thứ tự đi (đầu ÷ cuối) | ${s1.value.toFixed(2)} (${s1.lo.toFixed(2)}–${s1.hi.toFixed(2)}) | ≤ ${t.m1} | ${ok(g.m1)} |`,
    `| 2 | Người nhiều đất nhất sau vòng 10 thắng | ${pct(r2.value)} (${pct(r2.lo)}–${pct(r2.hi)}); công bằng ${pct(1 / m.players)} | ≤ ${pct(t.m2)} | ${ok(g.m2)} |`,
    `| 3 | Người đủ bộ màu đầu tiên thắng | ${pct(r3.value)} (${pct(r3.lo)}–${pct(r3.hi)}) | ≤ ${pct(t.m3)} | ${ok(g.m3)} |`,
    `| 4 | Giành ngược về chủ cũ / ván | ${m.m4_reclaimsPerGame.toFixed(2)} | ≤ ${t.m4} | ${ok(g.m4)} |`,
    `| 5 | Lật ngược: người dẫn tài sản ở vòng 20 không thắng | ${pct(m.m5_comeback.rate.value)} (${pct(m.m5_comeback.rate.lo)}–${pct(m.m5_comeback.rate.hi)}) | ≥ ${pct(t.m5Comeback)} (tạm) | ${ok(g.m5)} |`,
    `| — | Kết thúc bằng phá sản; trung vị số vòng (chỉ báo cáo) | ${pct(m.m5_length.earlyEndRate)}; ${m.m5_length.medianRounds} vòng | — | — |`,
  ].join('\n');
}

function seatTable(m: BalanceMetrics): string {
  const rows = m.m1_seatBias.winRateBySeat.map(
    (w, i) => `| ${i + 1} | ${pct(w.value)} (${pct(w.lo)}–${pct(w.hi)}) |`,
  );
  return ['| Ghế (thứ tự đi) | Tỷ lệ thắng |', '| --- | --- |', ...rows].join('\n');
}

function extrasLine(m: BalanceMetrics): string {
  const e = m.extras;
  const gini = Object.entries(m.gini)
    .map(([k, v]) => `${k.replace('round', 'v')}=${v.toFixed(3)}`)
    .join(', ');
  return (
    `Mua lại/ván ${e.buyoutsPerGame.toFixed(2)} · đấu giá đất trống/ván ${e.auctionsPerGame.toFixed(2)} ` +
    `(bán được ${pct(e.auctionSoldRate)}) · bán tháo/ván ${e.distressSalesPerGame.toFixed(2)} · ` +
    `ngân hàng mua giá sàn/ván ${e.bankBuysPerGame.toFixed(2)}\n\nGini tài sản ròng: ${gini}`
  );
}

function save(out: string | undefined, name: string, data: unknown, md?: string): void {
  if (!out) return;
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, `${name}.json`), JSON.stringify(data, null, 2) + '\n');
  if (md) writeFileSync(join(out, `${name}.md`), md + '\n');
  log(`Đã ghi ${join(out, name)}.json${md ? ' + .md' : ''}`);
}

// ---------------------------------------------------------------------------------
// Lệnh
// ---------------------------------------------------------------------------------

async function cmdRun(a: Args) {
  const rulesName = str(a, 'rules', 'v0.1');
  const rules = loadRules(rulesName, parseSets(a));
  const players = num(a, 'players', 6);
  const games = num(a, 'games', 20000);
  const seed = str(a, 'seed', 'run');
  const botParams = parseSets(a, 'bot') as Partial<BasicParams>;
  const botLabel = Object.keys(botParams).length
    ? Object.entries(botParams)
        .map(([k, v]) => `${k}=${v}`)
        .join(',')
    : 'basic';
  const t0 = Date.now();
  log(
    `run: ${rules.rules_version}, ${players} người, ${games} ván, bot ${botLabel}, ${WORKERS} luồng…`,
  );
  const bots = Array.from({ length: players }, () => botParams);
  const { summaries } = await simulate(rules, players, games, seed, bots);
  const m = aggregate(summaries);
  const g = checkGate1(m);
  const secs = (Date.now() - t0) / 1000;
  const md = [
    `## ${rules.rules_version} — ${players} người, ${games} ván, bot ${botLabel} (seed "${seed}")`,
    '',
    metricsTable(m, g),
    '',
    seatTable(m),
    '',
    extrasLine(m),
    '',
    `Đạt ${g.passed}/5 chỉ số của Cổng 1. Thời gian ${secs.toFixed(1)} s.`,
  ].join('\n');
  console.log(md);
  const suffix = botLabel === 'basic' ? '' : `-${str(a, 'label', 'custom-bots')}`;
  save(
    str(a, 'out', '') || undefined,
    `run-${rules.rules_version}-${players}p${suffix}`,
    { rules, players, games, seed, bots: botParams, metrics: m, gate: g },
    md,
  );
}

interface SweepParam {
  key: keyof RulesConfig;
  values: readonly (number | boolean)[];
}

/** Dải test trong Bảng tham số của tài liệu thiết kế. */
const SWEEP_SPACE: SweepParam[] = [
  { key: 'starting_cash', values: [1200, 1500, 2000] },
  { key: 'pass_go_bonus', values: [150, 200, 250] },
  { key: 'auction_min_bid_ratio', values: [0, 0.1, 0.3] },
  { key: 'buyout_base', values: [1.5, 2, 2.5, 3] },
  { key: 'buyout_step', values: [0, 0.25, 0.5, 1] },
  { key: 'hotel_blocks_buyout', values: [true, false] },
  { key: 'mortgage_ratio', values: [0.3, 0.5, 0.6] },
  { key: 'max_rounds', values: [40, 60, 80] },
  { key: 'asset_tax_rate', values: [0.05, 0.1, 0.15, 0.2] },
  { key: 'income_tax_rate', values: [0.1, 0.2, 0.3] },
];

async function cmdSweep(a: Args) {
  const base = loadRules(str(a, 'rules', 'v0.1'));
  const players = num(a, 'players', 6);
  const samples = num(a, 'samples', 120);
  const screen = num(a, 'screen', 2000);
  const confirm = num(a, 'confirm', 20000);
  const top = num(a, 'top', 5);
  const finalists = num(a, 'finalists', top * 3);
  const seed = str(a, 'seed', 'sweep');
  const rng = new Rng(`sweep-${seed}`);
  const seen = new Set<string>();
  const configs: Array<Record<string, number | boolean>> = [{}];
  seen.add('{}');
  const total = SWEEP_SPACE.reduce((n, p) => n * p.values.length, 1);
  while (configs.length < Math.min(samples, total)) {
    const o: Record<string, number | boolean> = {};
    for (const p of SWEEP_SPACE) {
      const v = rng.pick(p.values);
      if (v !== base[p.key]) o[p.key] = v;
    }
    const k = JSON.stringify(o);
    if (!seen.has(k)) {
      seen.add(k);
      configs.push(o);
    }
  }
  log(
    `sweep: ${configs.length} cấu hình × ${screen} ván (sàng lọc), ${players} người, ${WORKERS} luồng…`,
  );
  const screened: Array<{
    overrides: Record<string, number | boolean>;
    gate: GateCheck;
    metrics: BalanceMetrics;
  }> = [];
  for (const [i, o] of configs.entries()) {
    const rules = parseRules({ ...base, ...o, rules_version: `${base.rules_version}+s${i}` });
    const m = aggregate((await simulate(rules, players, screen, `${seed}-screen`)).summaries);
    screened.push({ overrides: o, gate: checkGate1(m), metrics: m });
    if ((i + 1) % 10 === 0) log(`  sàng lọc ${i + 1}/${configs.length}`);
  }
  const rank = (x: { gate: GateCheck }, y: { gate: GateCheck }) =>
    y.gate.passed - x.gate.passed || x.gate.distance - y.gate.distance;
  screened.sort(rank);
  log(`sweep: xác nhận ${finalists} cấu hình tốt nhất × ${confirm} ván (seed mới)…`);
  const confirmed: Array<{
    overrides: Record<string, number | boolean>;
    gate: GateCheck;
    metrics: BalanceMetrics;
    metrics4p?: BalanceMetrics;
  }> = [];
  for (const s of screened.slice(0, finalists)) {
    const rules = parseRules({ ...base, ...s.overrides });
    const m = aggregate((await simulate(rules, players, confirm, `${seed}-confirm`)).summaries);
    confirmed.push({ overrides: s.overrides, gate: checkGate1(m), metrics: m });
  }
  confirmed.sort(rank);
  const best = confirmed.slice(0, top);
  if (players !== 4) {
    for (const b of best) {
      const rules = parseRules({ ...base, ...b.overrides });
      b.metrics4p = aggregate((await simulate(rules, 4, confirm, `${seed}-confirm4`)).summaries);
    }
  }
  const fmtO = (o: Record<string, unknown>) =>
    Object.keys(o).length
      ? Object.entries(o)
          .map(([k, v]) => `\`${k}\`=${v}`)
          .join(', ')
      : '(mặc định v0.1)';
  const md = [
    `## Quét tham số — ${players} người`,
    '',
    `${configs.length} cấu hình trong dải test × ${screen} ván để sàng lọc; ${finalists} cấu hình tốt nhất chạy lại ${confirm} ván với seed khác. Xếp theo số chỉ số đạt, rồi theo khoảng cách tới mục tiêu.`,
    '',
    `| Hạng | Thay đổi so với ${base.rules_version} | Đạt | 1 lệch (6p) | 1 lệch (4p) | 2 | 3 | 4 | 5 lật ngược | trung vị vòng |`,
    '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |',
    ...best.map((b, i) => {
      const m = b.metrics;
      return `| ${i + 1} | ${fmtO(b.overrides)} | ${b.gate.passed}/5 | ${m.m1_seatBias.firstOverLast.value.toFixed(2)} | ${b.metrics4p ? b.metrics4p.m1_seatBias.firstOverLast.value.toFixed(2) : '—'} | ${pct(m.m2_earlyLandLeader.winRate.value)} | ${pct(m.m3_firstMonopoly.winRate.value)} | ${m.m4_reclaimsPerGame.toFixed(2)} | ${pct(m.m5_comeback.rate.value)} | ${m.m5_length.medianRounds} |`;
    }),
    '',
    `Mặc định ${base.rules_version} trong vòng sàng lọc: đạt ${screened.find((s) => Object.keys(s.overrides).length === 0)!.gate.passed}/5.`,
  ].join('\n');
  console.log(md);
  save(
    str(a, 'out', '') || undefined,
    `sweep-${base.rules_version}-${players}p`,
    {
      base,
      players,
      screen,
      confirm,
      seed,
      best,
      screened: screened.map((s) => ({ overrides: s.overrides, gate: s.gate })),
    },
    md,
  );
}

async function cmdSkill(a: Args) {
  const rules = loadRules(str(a, 'rules', 'v0.1'), parseSets(a));
  const players = num(a, 'players', 4);
  const screen = num(a, 'screen', 2000);
  const confirm = num(a, 'confirm', 20000);
  const seed = str(a, 'seed', 'skill');
  const grid = strategyGrid();
  const fair = 1 / players;
  log(
    `skill: ${grid.length} chiến thuật × ${screen} ván, 1 chiến thuật + ${players - 1} bot basic…`,
  );
  const rows: Array<{ name: string; params: Partial<BasicParams>; winRate: number }> = [];
  for (const s of grid) {
    const bots = [s.params, ...Array.from({ length: players - 1 }, () => ({}))];
    const r = await simulate(rules, players, screen, `${seed}-screen`, bots);
    rows.push({ ...s, winRate: r.winnerBots.filter((b) => b === 0).length / screen });
  }
  rows.sort((x, y) => y.winRate - x.winRate);
  const best = rows[0]!;
  log(`skill: xác nhận "${best.name}" × ${confirm} ván (seed mới, tránh thiên lệch do chọn)…`);
  const bots = [best.params, ...Array.from({ length: players - 1 }, () => ({}))];
  const r = await simulate(rules, players, confirm, `${seed}-confirm`, bots);
  const w = wilson(r.winnerBots.filter((b) => b === 0).length, confirm);
  const gap = { value: w.value - fair, lo: w.lo - fair, hi: w.hi - fair };
  const passed = gap.value >= 0.05;
  const pp = (x: number) => `${x >= 0 ? '+' : ''}${(x * 100).toFixed(1)}`;
  const md = [
    `## Chỉ số 6 — khoảng cách kỹ năng, ${rules.rules_version}, ${players} người`,
    '',
    `Mỗi chiến thuật chơi ${screen} ván với ${players - 1} bot basic (ghế bốc thăm). Chiến thuật tốt nhất được chạy lại ${confirm} ván với seed mới.`,
    '',
    `**Tốt nhất: \`${best.name}\`** — tỷ lệ thắng ${pct(w.value)} (${pct(w.lo)}–${pct(w.hi)}), công bằng ${pct(fair)}. Khoảng cách **${pp(gap.value)} điểm %** (${pp(gap.lo)} đến ${pp(gap.hi)}). Mục tiêu ≥ +5: ${passed ? '✅' : '❌'}`,
    '',
    '| Chiến thuật | Tỷ lệ thắng (sàng lọc) | Khoảng cách |',
    '| --- | --- | --- |',
    ...rows
      .slice(0, 10)
      .map((x) => `| \`${x.name}\` | ${pct(x.winRate)} | ${pp(x.winRate - fair)} |`),
    `| … (${rows.length} chiến thuật) | | |`,
    `| \`${rows[rows.length - 1]!.name}\` (kém nhất) | ${pct(rows[rows.length - 1]!.winRate)} | ${pp(rows[rows.length - 1]!.winRate - fair)} |`,
  ].join('\n');
  console.log(md);
  save(
    str(a, 'out', '') || undefined,
    `skill-${rules.rules_version}-${players}p`,
    { rules, players, screen, confirm, seed, best: { ...best, confirmed: w, gap }, screened: rows },
    md,
  );
}

const HELP = `diato-sim <run|sweep|skill> [tham số]

  run    Chạy N ván một cấu hình, in 6 chỉ số.      --rules v0.1|baseline|<file.json> --players 6 --games 20000
  sweep  Quét tham số trong dải test (E3-2).       --players 6 --samples 120 --screen 2000 --confirm 20000 --top 5
  skill  Chỉ số 6: chiến thuật tốt nhất vs basic.  --rules v0.1 --players 4 --screen 2000 --confirm 20000

  Chung: --seed <chuỗi> --workers <n> --out <thư mục> --set khoá=giá_trị --quiet
  run:   --bot khoá=giá_trị (tham số bot basic cho mọi ghế, ví dụ --bot declineToAuction=true) --label <tên file>`;

async function main() {
  const { cmd, args } = parseArgs(process.argv.slice(2));
  WORKERS = num(args, 'workers', WORKERS);
  QUIET = args.quiet === true;
  if (cmd === 'run') return cmdRun(args);
  if (cmd === 'sweep') return cmdSweep(args);
  if (cmd === 'skill') return cmdSkill(args);
  console.log(HELP);
}

if (isMainThread) {
  main().catch((e: unknown) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
}
