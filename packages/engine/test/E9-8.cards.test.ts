// E9-8 đợt 1: 7 thẻ Cơ hội / Khí vận mới (bộ thẻ cards.v0_2.json, luật v0.4).
import { describe, expect, it } from 'vitest';
import type { DeckName, GameState } from '../src';
import { aimAt, cardsV2, newGame, ofType, own, player, run, seatId } from './helpers';

const CHANCE = 7;
const COMMUNITY = 17;

/** Ván 4 người dùng bộ thẻ mới; người đang đi sắp dừng ở ô thẻ với thẻ `cardId` nằm trên cùng. */
function drawNext(deck: DeckName, cardId: string): GameState {
  const s = newGame(4, {}, 'e9-8', cardsV2);
  s.decks[deck].draw = [cardId, ...s.decks[deck].draw.filter((c) => c !== cardId)];
  aimAt(s, deck === 'chance' ? CHANCE : COMMUNITY);
  return s;
}

const roll = (s: GameState) => run(s, { type: 'ROLL', playerId: seatId(s, 0) });

describe('E9-8 thẻ mới', () => {
  it('bộ thẻ mới vẫn 16 Cơ hội + 16 Khí vận', () => {
    expect(cardsV2.cards.filter((c) => c.deck === 'chance')).toHaveLength(16);
    expect(cardsV2.cards.filter((c) => c.deck === 'community')).toHaveLength(16);
  });

  it('Đất vàng giá mềm: tới ô trống gần nhất phía trước, mua giảm 25%', () => {
    const s = drawNext('chance', 'ch_cheap_land');
    own(s, 8, seatId(s, 1)); // ô 8 đã có chủ → ô trống kế tiếp là 9 (giá 120)
    const me = seatId(s, 0);
    const cash = player(s, me).cash;
    const r = roll(s);
    expect(r.state.phase).toBe('AWAIT_BUY_DECISION');
    expect(r.state.pendingBuy).toEqual({ tileIndex: 9, price: 90 });
    const b = run(r.state, { type: 'BUY', playerId: me });
    expect(ofType(b.events, 'BOUGHT')[0]!.payload).toMatchObject({ tileIndex: 9, price: 90 });
    expect(player(b.state, me).cash).toBe(cash - 90);
  });

  it('Đất vàng giá mềm: thiếu tiền giá giảm thì không có nút mua; từ chối thì đấu giá như thường', () => {
    const s = drawNext('chance', 'ch_cheap_land');
    const me = seatId(s, 0);
    player(s, me).cash = 50;
    const r = roll(s);
    expect(r.state.pendingBuy!.price).toBe(75); // ô 8, giá 100
    const d = run(r.state, { type: 'DECLINE', playerId: me });
    expect(d.state.phase).toBe('AUCTION_BIDDING');
  });

  it('Đấu giá khẩn: ô trống rẻ nhất được đấu giá úp, mọi người cùng ra giá', () => {
    const s = drawNext('chance', 'ch_urgent_auction');
    own(s, 1, seatId(s, 2)); // ô 1 (60) đã có chủ → rẻ nhất còn lại là ô 3 (60)
    const r = roll(s);
    const started = ofType(r.events, 'AUCTION_STARTED')[0]!;
    expect(started.payload.tileIndex).toBe(3);
    expect(started.payload.eligible).toHaveLength(4);
    expect(r.state.phase).toBe('AUCTION_BIDDING');
  });

  it('Vé số: ra đôi nhận 300, không ra đôi không nhận gì', () => {
    const win = drawNext('chance', 'ch_lottery');
    win.riggedDice.push(4, 4);
    const me = seatId(win, 0);
    const before = player(win, me).cash;
    const w = roll(win);
    expect(ofType(w.events, 'DICE_ROLLED').map((e) => e.payload.purpose)).toContain('lottery');
    expect(player(w.state, me).cash).toBe(before + 300);

    const lose = drawNext('chance', 'ch_lottery');
    lose.riggedDice.push(4, 5);
    const l = roll(lose);
    expect(player(l.state, me).cash).toBe(before);
  });

  it('Quỹ hỗ trợ khởi nghiệp: người tài sản ròng thấp nhất nhận 150, không phải người rút', () => {
    const s = drawNext('community', 'kv_startup_fund');
    const poor = seatId(s, 2);
    player(s, poor).cash = 100;
    const r = roll(s);
    expect(player(r.state, poor).cash).toBe(250);
    expect(player(r.state, seatId(s, 0)).cash).toBe(player(s, seatId(s, 0)).cash);
  });

  it('Thuế đại gia: người giàu nhất nộp 10% tiền mặt, chia đều cho 3 người còn lại', () => {
    const s = drawNext('community', 'kv_wealth_tax');
    const rich = seatId(s, 1);
    player(s, rich).cash = 3000;
    const others = [0, 2, 3].map((i) => seatId(s, i));
    const before = others.map((id) => player(s, id).cash);
    const r = roll(s);
    expect(player(r.state, rich).cash).toBe(2700);
    others.forEach((id, i) => expect(player(r.state, id).cash).toBe(before[i]! + 100));
  });

  it('Lãi suất tăng: mọi người nộp 5% tiền mặt cho ngân hàng (làm tròn xuống)', () => {
    const s = drawNext('community', 'kv_rate_hike');
    const cash = [1500, 333, 0, 2000];
    s.players.forEach((p, i) => (p.cash = cash[i]!));
    const r = roll(s);
    expect(r.state.players.map((p) => p.cash)).toEqual([1425, 317, 0, 1900]);
  });

  it('Kích cầu: mọi người còn sống nhận 50', () => {
    const s = drawNext('community', 'kv_stimulus');
    s.players[3]!.alive = false;
    s.players[3]!.cash = 0;
    const before = s.players.map((p) => p.cash);
    const r = roll(s);
    expect(r.state.players.map((p) => p.cash)).toEqual([
      before[0]! + 50,
      before[1]! + 50,
      before[2]! + 50,
      0,
    ]);
  });
});
