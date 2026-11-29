import { cardsFiles, defaultBoard, defaultCards, defaultRules } from '@diato/rules-data';
import { createGame, parseBoard, parseCards, parseRules, step } from '../src';
import type { Action, CardsDef, GameEvent, GameState, PlayerId, RulesConfig } from '../src';

export const board = parseBoard(defaultBoard);
export const cards = parseCards(defaultCards);
export const rules = parseRules(defaultRules);
/** Bộ thẻ E9-8 đợt 1 (luật v0.4). */
export const cardsV2 = parseCards(cardsFiles['cards.v0_2.json']);

export function newGame(
  n = 4,
  overrides: Partial<RulesConfig> = {},
  seed = 'test',
  cardSet: CardsDef = cards,
): GameState {
  const config = { ...rules, ...overrides } as RulesConfig;
  const seats = Array.from({ length: n }, (_, i) => ({
    id: `p${i + 1}`,
    name: `P${i + 1}`,
    isBot: true,
  }));
  return createGame(config, board, cardSet, seats, seed).state;
}

/** id của người ngồi ghế `seat` (thứ tự đi). */
export const seatId = (s: GameState, seat: number): PlayerId => s.players[seat]!.id;
export const player = (s: GameState, id: PlayerId) => s.players.find((p) => p.id === id)!;

export interface Run {
  state: GameState;
  events: GameEvent[];
}

/** Áp dụng lần lượt các action; ném lỗi nếu có action không hợp lệ. */
export function run(s: GameState, ...actions: Action[]): Run {
  let state = s;
  const events: GameEvent[] = [];
  for (const a of actions) {
    const r = step(state, a);
    if (!r.ok) throw new Error(`${a.type} bị từ chối: ${r.error.code} ${r.error.message}`);
    state = r.state;
    events.push(...r.events);
  }
  return { state, events };
}

export function expectError(s: GameState, a: Action): string {
  const r = step(s, a);
  if (r.ok) throw new Error(`${a.type} lẽ ra phải bị từ chối`);
  return r.error.code;
}

/** Đặt chủ cho ô (sửa trực tiếp state test). */
export function own(s: GameState, idx: number, id: PlayerId | null, houses = 0, k = 0): void {
  const t = s.tiles[idx]!;
  t.ownerId = id;
  t.houses = houses;
  t.buyoutCount = k;
  if (id && board.tiles[idx]!.group) {
    const g = board.tiles[idx]!.group!;
    const all = board.tiles.every((d, i) => d.group !== g || s.tiles[i]!.ownerId === id);
    s.monopolies[g] = all ? id : null;
  }
}

/** Đặt người đang đi đứng cách ô `idx` đúng 5 bước và gieo sẵn 2+3. */
export function aimAt(s: GameState, idx: number): void {
  const p = s.players[s.activeSeat]!;
  p.position = (idx - 5 + 40) % 40;
  s.riggedDice.push(2, 3);
}

export const types = (events: GameEvent[]) => events.map((e) => e.type);
export const ofType = <T extends GameEvent['type']>(events: GameEvent[], t: T) =>
  events.filter((e): e is Extract<GameEvent, { type: T }> => e.type === t);
