// Chạy trọn một ván headless với các bot. Dùng chung cho sim-cli và test.
import { applyInPlace, createGame, legalActions, viewFor } from '@diato/engine';
import type {
  BoardDef,
  CardsDef,
  GameEvent,
  GameState,
  PlayerId,
  RulesConfig,
} from '@diato/engine';
import type { Bot } from './index';

export interface PlayOptions {
  config: RulesConfig;
  board: BoardDef;
  cards: CardsDef;
  seed: string;
  /** Một bot cho mỗi ghế; id người chơi = `b0`, `b1`, ... theo thứ tự trong mảng. */
  bots: readonly Bot[];
  /** Giới hạn an toàn số action (chống treo). */
  maxActions?: number;
  /** Có giữ toàn bộ event không (tốn bộ nhớ). Mặc định gọi onEvent cho từng event. */
  onEvent?: (e: GameEvent) => void;
}

export interface PlayResult {
  state: GameState;
  /** botIndex theo thứ tự đi (seat): seatToBot[seat] = chỉ số trong mảng bots. */
  seatToBot: number[];
  actions: number;
}

export function playGame(o: PlayOptions): PlayResult {
  const seats = o.bots.map((b, i) => ({ id: `b${i}`, name: `${b.name}#${i}`, isBot: true }));
  const { state, events } = createGame(o.config, o.board, o.cards, seats, o.seed);
  events.forEach((e) => o.onEvent?.(e));
  const botOf = new Map<PlayerId, Bot>(seats.map((s, i) => [s.id, o.bots[i]!]));
  const max = o.maxActions ?? 200_000;
  let n = 0;
  while (state.phase !== 'GAME_OVER') {
    if (++n > max) throw new Error(`Ván ${o.seed} vượt ${max} action — nghi treo`);
    const actor = nextActor(state);
    const legal = legalActions(state, actor);
    const action = botOf.get(actor)!.decide(viewFor(state, actor), legal);
    const r = applyInPlace(state, action);
    if (!r.ok) {
      throw new Error(
        `Bot ${actor} gửi action sai ở ván ${o.seed}: ${r.error.code} ${r.error.message} ${JSON.stringify(action)}`,
      );
    }
    if (o.onEvent) for (const e of r.events) o.onEvent(e);
  }
  return {
    state,
    seatToBot: state.players.map((p) => Number(p.id.slice(1))),
    actions: n,
  };
}

/** Ai cần hành động tiếp theo. */
export function nextActor(s: GameState): PlayerId {
  if (s.phase === 'AUCTION_BIDDING') {
    const a = s.auction!;
    const id = a.eligible.find((x) => !(x in a.bids));
    if (id) return id;
  }
  if (s.phase === 'DEBT_RESOLUTION') return s.debt!.debtorId;
  return s.players[s.activeSeat]!.id;
}
