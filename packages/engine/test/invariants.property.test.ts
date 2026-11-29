// E1-10 (khung): bất biến chạy trên ván ngẫu nhiên. Sprint 1 nâng lên 10.000 ván + golden files.
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { Rng, applyInPlace, legalActions } from '../src';
import type { Action, CardsDef, GameEvent, GameState, LegalAction, RulesConfig } from '../src';
import { cards, cardsV2, newGame } from './helpers';

function actorOf(s: GameState): string {
  if (s.phase === 'AUCTION_BIDDING')
    return s.auction!.eligible.find((id) => !(id in s.auction!.bids))!;
  if (s.phase === 'DEBT_RESOLUTION') return s.debt!.debtorId;
  return s.players[s.activeSeat]!.id;
}

function randomAction(rng: Rng, legal: LegalAction[]): Action {
  const a = rng.pick(legal);
  if (a.type !== 'SUBMIT_BID') return a;
  if (a.min > a.max || (a.allowPass && rng.float() < 0.5))
    return { type: 'SUBMIT_BID', playerId: a.playerId, amount: a.allowPass ? 0 : a.min };
  return { type: 'SUBMIT_BID', playerId: a.playerId, amount: a.min + rng.int(a.max - a.min + 1) };
}

/** Dòng tiền giữa người chơi và ngân hàng suy ra từ event (dương = ngân hàng trả cho người chơi). */
function bankFlow(events: GameEvent[]): number {
  let f = 0;
  for (const e of events) {
    switch (e.type) {
      case 'PASSED_GO':
      case 'COLLECTED':
        f += e.payload.amount;
        break;
      case 'HOUSE_SOLD':
        f += e.payload.refund;
        break;
      case 'BANK_BOUGHT':
        f += e.payload.price;
        break;
      case 'PAID':
        if (e.payload.creditorId === null) f -= e.payload.amount;
        break;
      case 'BOUGHT':
        f -= e.payload.price;
        break;
      case 'HOUSE_BUILT':
        f -= e.payload.cost;
        break;
      case 'AUCTION_WON':
        if (e.payload.kind === 'unowned') f -= e.payload.price;
        break;
      case 'BANKRUPT':
        if (e.payload.creditorId === null) f -= e.payload.cashTransferred;
        break;
    }
  }
  return f;
}

function check(cond: boolean, msg: string): void {
  if (!cond) throw new Error(msg);
}

const totalCash = (s: GameState) => s.players.reduce((n, p) => n + p.cash, 0);

function playRandom(
  seed: string,
  n: number,
  maxRounds: number,
  extra: Partial<RulesConfig> = {},
  cardSet: CardsDef = cards,
): GameState {
  const s = newGame(n, { max_rounds: maxRounds, ...extra }, seed, cardSet);
  const rng = new Rng(`actions-${seed}`);
  let guard = 0;
  while (s.phase !== 'GAME_OVER') {
    if (++guard > 100_000) throw new Error(`treo ở seed ${seed}`);
    const before = totalCash(s);
    const actor = actorOf(s);
    const legal = legalActions(s, actor);
    check(legal.length > 0, `không có action hợp lệ cho ${actor} ở ${s.phase}`);
    const r = applyInPlace(s, randomAction(rng, legal));
    if (!r.ok) throw new Error(`${r.error.code}: ${r.error.message}`);
    // Bảo toàn tiền: tổng tiền người chơi chỉ đổi qua giao dịch với ngân hàng.
    check(totalCash(s) - before === bankFlow(r.events), 'tiền không bảo toàn');
    for (const p of s.players) {
      // Không ai âm tiền sau khi một action xử lý xong; người phá sản không còn tiền.
      check(p.cash >= 0, `${p.id} âm tiền`);
      check(p.alive || p.cash === 0, `${p.id} đã phá sản nhưng còn tiền`);
    }
    for (const t of s.tiles) {
      check(t.houses >= 0 && t.houses <= 5, `ô ${t.index}: số nhà ${t.houses}`);
      if (t.ownerId === null) {
        // buyoutCount về 0 khi ô về ngân hàng; đất trống không có nhà.
        check(t.buyoutCount === 0 && t.houses === 0, `ô trống ${t.index} còn k/nhà`);
      } else {
        check(
          s.players.find((p) => p.id === t.ownerId)!.alive,
          `ô ${t.index} thuộc người đã phá sản`,
        );
      }
      if (t.houses > 0)
        check(s.board.tiles[t.index]!.kind === 'property', `nhà trên ô không phải đất`);
    }
  }
  // Mọi ván đều kết thúc trước max_rounds + 1.
  expect(s.round).toBeLessThanOrEqual(maxRounds);
  return s;
}

describe('bất biến trên ván ngẫu nhiên (fast-check)', () => {
  it('bảo toàn tiền, không âm tiền, k về 0, ván luôn kết thúc', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 12 }),
        fc.integer({ min: 3, max: 6 }),
        fc.integer({ min: 5, max: 40 }),
        (seed, n, rounds) => {
          playRandom(seed, n, rounds);
        },
      ),
      { numRuns: 300 },
    );
  }, 120_000);

  it('bất biến giữ nguyên với luật v0.2 (xây khi dừng chân, thuế đất, ô thuế theo %)', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 12 }),
        fc.integer({ min: 3, max: 6 }),
        fc.integer({ min: 1, max: 10 }),
        fc.double({ min: 0, max: 0.5, noNaN: true }),
        (seed, n, interval, rate) => {
          playRandom(seed, n, 40, {
            build_mode: 'on_landing',
            land_tax_go_passes: interval,
            land_tax_rate: rate,
            asset_tax_rate: rate,
            income_tax_rate: rate,
          });
        },
      ),
      { numRuns: 200 },
    );
  }, 120_000);

  it('phát lại: cùng seed + cùng chuỗi action cho cùng trạng thái cuối', () => {
    const a = playRandom('replay', 4, 30);
    const b = playRandom('replay', 4, 30);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });

  it('bất biến giữ nguyên với bộ thẻ E9-8 (luật v0.4)', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 12 }),
        fc.integer({ min: 3, max: 6 }),
        fc.integer({ min: 5, max: 40 }),
        (seed, n, rounds) => {
          playRandom(seed, n, rounds, { build_mode: 'on_landing' }, cardsV2);
        },
      ),
      { numRuns: 200 },
    );
  }, 120_000);
});
