import { describe, expect, it } from 'vitest';
import { propertyValue, taxTileDue } from '../src';
import { aimAt, newGame, ofType, own, player, run, seatId } from './helpers';

const V02 = { asset_tax_rate: 0.1, income_tax_rate: 0.2 } as const;

describe('R-11 (v0.2): ô thuế tính theo phần trăm', () => {
  it('ô Thuế tài sản (ô 38) = 10% × (giá gốc đất + giá xây nhà), không tính tiền mặt', () => {
    const s = newGame(4, V02);
    const id = seatId(s, 0);
    own(s, 19, id, 2); // 200 + 2×100
    own(s, 5, id); // 200
    expect(propertyValue(s, id)).toBe(600);
    expect(taxTileDue(s, id, 38)).toBe(60);
    aimAt(s, 38);
    const r = run(s, { type: 'ROLL', playerId: id });
    expect(ofType(r.events, 'PAID')[0]!.payload).toMatchObject({ amount: 60, reason: 'tax' });
    expect(player(r.state, id).cash).toBe(1440);
  });

  it('không có đất thì ô Thuế tài sản thu 0', () => {
    const s = newGame(4, V02);
    expect(taxTileDue(s, seatId(s, 0), 38)).toBe(0);
  });

  it('ô Thuế thu nhập (ô 4) = 20% × tiền nhận được từ lần qua Xuất phát gần nhất', () => {
    const s = newGame(4, V02);
    const [a, b] = s.players.map((p) => p.id) as [string, string];
    own(s, 39, b); // thuê 50
    // a đi từ 34 → 39 (trả thuê cho b), b nhận 50
    player(s, a).position = 34;
    s.riggedDice.push(2, 3);
    let r = run(
      s,
      { type: 'ROLL', playerId: a },
      { type: 'SKIP_BUYOUT', playerId: a },
      { type: 'END_TURN', playerId: a },
    );
    expect(player(r.state, b).incomeSinceGo).toBe(50);
    // b đi từ 38 → 4: qua Xuất phát (thu nhập tính lại = 200), rồi dừng ô Thuế thu nhập → 20% × 200 = 40
    player(r.state, b).position = 38;
    r.state.riggedDice.push(2, 4);
    r = run(r.state, { type: 'ROLL', playerId: b });
    expect(ofType(r.events, 'PAID')[0]!.payload).toMatchObject({
      payerId: b,
      amount: 40,
      reason: 'tax',
    });
  });

  it('thu nhập gồm tiền thuê, thẻ, bán nhà, mua lại; qua Xuất phát thì tính lại', () => {
    const s = newGame(4, V02);
    const [a, b] = s.players.map((p) => p.id) as [string, string];
    own(s, 19, b);
    aimAt(s, 19);
    const r = run(s, { type: 'ROLL', playerId: a }, { type: 'BUYOUT', playerId: a });
    // b nhận 16 tiền thuê + 400 tiền mua lại
    expect(player(r.state, b).incomeSinceGo).toBe(416);
    expect(taxTileDue(r.state, b, 4)).toBe(83);
  });

  it('luật v0.1 (tỷ lệ 0) vẫn nộp số cố định in trên ô', () => {
    const s = newGame(4);
    const id = seatId(s, 0);
    own(s, 19, id, 4);
    expect(taxTileDue(s, id, 38)).toBe(100);
    expect(taxTileDue(s, id, 4)).toBe(200);
  });
});

describe('v0.3: thuế thu nhập 50% hoặc 20% tiền mặt', () => {
  it('income_tax_base = income, 50%', () => {
    const s = newGame(4, { income_tax_rate: 0.5, income_tax_base: 'income' });
    const id = seatId(s, 0);
    player(s, id).incomeSinceGo = 300;
    expect(taxTileDue(s, id, 4)).toBe(150);
  });

  it('income_tax_base = cash, 20% tiền mặt đang có', () => {
    const s = newGame(4, { income_tax_rate: 0.2, income_tax_base: 'cash' });
    const id = seatId(s, 0);
    player(s, id).cash = 1234;
    expect(taxTileDue(s, id, 4)).toBe(246);
  });
});
