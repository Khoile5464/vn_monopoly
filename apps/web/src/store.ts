// Store giao diện. MVP chạy engine ngay trong trình duyệt (ADR-001). Giao diện không chứa luật:
// nút bấm lấy từ legalActions, dữ liệu hiển thị lấy từ viewFor và các hàm đọc của engine.
import { PLAYTEST_BOT, basicBot } from '@diato/bots';
import type { Bot } from '@diato/bots';
import { createGame, parseBoard, parseCards, parseRules, step } from '@diato/engine';
import type { Action, GameEvent, GameState, PlayerId } from '@diato/engine';
import { cardsDataFor, defaultBoard, rulesPresets } from '@diato/rules-data';
import { create } from 'zustand';
import { describeEvent } from './format';
import { clearSession, loadSession, saveSession } from './session';
import { addEvents } from './stats';
import type { Stats } from './stats';
import type { Session } from './session';

export interface SeatConfig {
  name: string;
  isBot: boolean;
}

export interface LogEntry {
  id: number;
  round: number;
  text: string;
  kind: string;
}

export const RULE_OPTIONS = [
  {
    key: 'v0.4',
    label: 'v0.4 (nháp) — v0.3 + 7 thẻ Cơ hội / Khí vận mới (đuổi kịp, đấu giá khẩn, vé số…)',
  },
  {
    key: 'v0.3',
    label: 'v0.3 (nháp) — v0.2 + mua lại 3×, đủ bộ màu thuê ×2 (cả ô có nhà), thuế thu nhập 50%',
  },
  { key: 'v0.2', label: 'v0.2 — xây khi dừng ở ô mình, ô thuế tính theo %' },
  { key: 'v0.1', label: 'v0.1 — đủ bộ màu mới xây (kiểu Monopoly)' },
  { key: 'baseline', label: 'Luật cũ — mua lại luôn ×2, không đấu giá' },
] as const;

const board = parseBoard(defaultBoard);

interface Store {
  game: GameState | null;
  rulesKey: string;
  log: LogEntry[];
  /** Thống kê từng người (E4-2). */
  stats: Stats;
  bots: Record<PlayerId, Bot>;
  /** Kết quả lần lật giá gần nhất, để hiện bảng giá kín vừa mở. */
  lastReveal: Extract<GameEvent, { type: 'AUCTION_REVEALED' }> | null;
  /** Người đã xác nhận đang cầm máy trong pha đấu giá (chế độ chuyển tay). */
  handoff: PlayerId | null;
  selectedTile: number | null;
  error: string | null;
  botDelay: number;
  paused: boolean;
  /** Hiệu ứng di chuyển + camera (chỉ để hiển thị, không ảnh hưởng luật). */
  anim: AnimState;
  camera: boolean;
  /** Ván đang chơi dưới dạng cấu hình + action (để lưu và báo lỗi). */
  session: Session | null;
  /** Hiện bảng luật chơi / bảng góp ý. */
  showRules: boolean;
  showFeedback: boolean;
  start(seats: SeatConfig[], rulesKey: string, seed: string, maxRounds: number): void;
  act(action: Action): void;
  confirmHandoff(id: PlayerId): void;
  selectTile(i: number | null): void;
  setBotDelay(ms: number): void;
  togglePause(): void;
  toggleCamera(): void;
  reset(): void;
  /** Mở lại ván đã lưu trong trình duyệt. Trả false nếu không có hoặc hỏng. */
  resume(): boolean;
  setShowRules(v: boolean): void;
  setShowFeedback(v: boolean): void;
}

export interface AnimState {
  /** Vị trí hiển thị tạm thời của quân đang di chuyển. */
  pos: Record<PlayerId, number>;
  /** Ô camera đang nhìn vào. */
  focus: number | null;
  /** Đang chạy hiệu ứng: chặn bot và nút bấm cho tới khi xong. */
  busy: boolean;
  /** Đang bước: camera trượt tuyến tính theo nhịp này (ms). null = lướt tự do. */
  walkMs: number | null;
}

const IDLE: AnimState = { pos: {}, focus: null, busy: false, walkMs: null };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Thời gian mỗi bước đi theo tốc độ đã chọn. */
export function stepMs(botDelay: number): number {
  if (botDelay === 0) return 0;
  return Math.min(220, Math.max(45, Math.round(botDelay / 5)));
}

/** Các ô quân đi qua: tiến theo chiều bàn cờ, riêng thẻ "lùi 3 ô" thì lùi. */
function pathOf(from: number, to: number): number[] {
  const back = (from - to + 40) % 40 === 3;
  const n = back ? 3 : (to - from + 40) % 40 || 40;
  return Array.from({ length: n }, (_, i) => (back ? from - i - 1 + 40 : from + i + 1) % 40);
}

let logId = 0;

export const useGame = create<Store>((set, get) => ({
  game: null,
  rulesKey: 'v0.4',
  log: [],
  stats: {},
  bots: {},
  lastReveal: null,
  handoff: null,
  selectedTile: null,
  error: null,
  botDelay: 500,
  paused: false,
  anim: IDLE,
  camera: true,
  session: null,
  showRules: false,
  showFeedback: false,

  start(seats, rulesKey, seed, maxRounds) {
    const config = parseRules({ ...(rulesPresets[rulesKey] as object), max_rounds: maxRounds });
    const setup = seats.map((s, i) => ({
      id: `p${i + 1}`,
      name: s.name || `Người ${i + 1}`,
      isBot: s.isBot,
    }));
    const cards = parseCards(cardsDataFor(config));
    const { state, events } = createGame(config, board, cards, setup, seed);
    const bots: Record<PlayerId, Bot> = {};
    for (const p of setup)
      if (p.isBot) bots[p.id] = basicBot(PLAYTEST_BOT, p.name, `${seed}-${p.id}`);
    set({
      game: state,
      rulesKey,
      bots,
      log: toLog(state, events),
      stats: addEvents({}, events),
      lastReveal: null,
      handoff: null,
      selectedTile: null,
      error: null,
      paused: false,
      anim: IDLE,
      session: {
        v: 1,
        rulesKey,
        seed,
        maxRounds,
        seats,
        actions: [],
        startedAt: new Date().toISOString(),
      },
    });
    saveSession(get().session!);
  },

  act(action) {
    const game = get().game;
    if (!game) return;
    const r = step(game, action);
    if (!r.ok) {
      set({ error: `${r.error.message} (${r.error.code})` });
      return;
    }
    const reveal = [...r.events].reverse().find((e) => e.type === 'AUCTION_REVEALED') as
      Extract<GameEvent, { type: 'AUCTION_REVEALED' }> | undefined;
    set({
      game: r.state,
      log: [...get().log, ...toLog(r.state, r.events)].slice(-400),
      stats: addEvents(get().stats, r.events),
      lastReveal: reveal ?? get().lastReveal,
      handoff: action.type === 'SUBMIT_BID' ? null : get().handoff,
      error: null,
    });
    const session = get().session;
    if (session) {
      const next = { ...session, actions: [...session.actions, action] };
      set({ session: next });
      saveSession(next);
    }
    const moves = r.events.filter((e) => e.type === 'MOVED');
    const ms = stepMs(get().botDelay);
    if (moves.length && ms > 0) void animateMoves(moves, ms);
    else {
      const last = moves[moves.length - 1];
      if (last) set({ anim: { pos: {}, focus: last.payload.to, busy: false, walkMs: null } });
    }
  },

  confirmHandoff(id) {
    set({ handoff: id });
  },
  selectTile(i) {
    set({ selectedTile: i });
  },
  setBotDelay(ms) {
    set({ botDelay: ms });
  },
  togglePause() {
    set({ paused: !get().paused });
  },
  toggleCamera() {
    set({ camera: !get().camera });
  },
  reset() {
    clearSession();
    set({
      session: null,
      game: null,
      log: [],
      stats: {},
      lastReveal: null,
      handoff: null,
      selectedTile: null,
      error: null,
      anim: IDLE,
    });
  },

  resume() {
    const saved = loadSession();
    if (!saved) return false;
    try {
      get().start(saved.seats, saved.rulesKey, saved.seed, saved.maxRounds);
      let game = get().game!;
      let log = get().log;
      let stats = get().stats;
      for (const a of saved.actions) {
        const r = step(game, a);
        if (!r.ok) throw new Error(`${a.type}: ${r.error.code}`);
        game = r.state;
        log = [...log, ...toLog(game, r.events)];
        stats = addEvents(stats, r.events);
      }
      set({ game, log: log.slice(-400), stats, session: saved, paused: true });
      saveSession(saved);
      return true;
    } catch {
      clearSession();
      get().reset();
      return false;
    }
  },
  setShowRules(v) {
    set({ showRules: v });
  },
  setShowFeedback(v) {
    set({ showFeedback: v });
  },
}));

/** Thời gian camera lướt tới chỗ quân trước khi quân bắt đầu đi. */
const PAN_MS = 450;

/** Cho quân đi từng ô, camera đi theo. Trạng thái luật đã cập nhật xong từ trước. */
async function animateMoves(
  moves: Extract<GameEvent, { type: 'MOVED' }>[],
  ms: number,
): Promise<void> {
  const set = useGame.setState;
  const camera = useGame.getState().camera;
  for (const m of moves) {
    const pid = m.payload.playerId;
    // 1) Camera tới chỗ quân trước, quân đứng yên ở ô xuất phát.
    set({
      anim: { pos: { [pid]: m.payload.from }, focus: m.payload.from, busy: true, walkMs: null },
    });
    if (camera) await sleep(PAN_MS);
    // 2) Quân đi từng ô, camera trượt đều theo cùng nhịp bước.
    const path = pathOf(m.payload.from, m.payload.to);
    const per = path.length > 12 ? Math.max(20, ms / 3) : ms; // thẻ đi xa thì chạy nhanh hơn
    for (const tile of path) {
      set({ anim: { pos: { [pid]: tile }, focus: tile, busy: true, walkMs: per } });
      await sleep(per);
    }
  }
  await sleep(ms * 2);
  const last = moves[moves.length - 1]!;
  set({ anim: { pos: {}, focus: last.payload.to, busy: false, walkMs: null } });
}

function toLog(s: GameState, events: GameEvent[]): LogEntry[] {
  const out: LogEntry[] = [];
  for (const e of events) {
    const text = describeEvent(s, e);
    if (text) out.push({ id: ++logId, round: e.round, text, kind: e.type });
  }
  return out;
}
