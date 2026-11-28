import { describe, expect, it } from 'vitest';
import { buyoutPrice, landTaxDue, legalActions } from '../src';
import { aimAt, newGame, ofType, own, player, run, seatId } from './helpers';

const V02 = { build_mode: 'on_landing', land_tax_go_passes: 5, land_tax_rate: 0.1 } as const;

describe('v0.2 R-10: dừng ở ô của mình thì được xây 1 nhà', () => {
  it('không cần đủ bộ; chỉ xây ở ô vừa dừng, 1 nhà mỗi lần', () => {
    const s = newGame(4, V02);
    const id = seatId(s, 0);
    own(s, 19, id);
    own(s, 16, id);
    aimAt(s, 19);
    let r = run(s, { type: 'ROLL', playerId: id });
    const builds = legalActions(r.state, id).filter((a) => a.type === 'BUILD');
    expect(builds).toEqual([{ type: 'BUILD', playerId: id, tileIndex: 19 }]);
    r = run(r.state, { type: 'BUILD', playerId: id, tileIndex: 19 });
    expect(r.state.tiles[19]!.houses).toBe(1);
    expect(player(r.state, id).cash).toBe(1400);
    expect(legalActions(r.state, id).some((a) => a.type === 'BUILD')).toBe(false);
  });

  it('dừng ở ô người khác hoặc ô trống thì không được xây', () => {
    const s = newGame(4, V02);
    const id = seatId(s, 0);
    own(s, 16, id);
    aimAt(s, 20);
    const r = run(s, { type: 'ROLL', playerId: id });
    expect(legalActions(r.state, id).map((a) => a.type)).toEqual(['END_TURN']);
  });

  it('bến xe, công ty không xây được; bán nhà không cần bán đều', () => {
    const s = newGame(4, V02);
    const id = seatId(s, 0);
    own(s, 5, id);
    own(s, 16, id, 1);
    own(s, 18, id, 3);
    aimAt(s, 5);
    const r = run(s, { type: 'ROLL', playerId: id });
    const types = legalActions(r.state, id).map(
      (a) => `${a.type}:${'tileIndex' in a ? a.tileIndex : ''}`,
    );
    expect(types.sort()).toEqual(['END_TURN:', 'SELL_HOUSE:16', 'SELL_HOUSE:18']);
  });
});

describe('R-15 thuế đất: qua Xuất phát đủ N lần thì nộp', () => {
  it('thuế = tỷ lệ × (giá gốc đất + giá xây nhà), làm tròn xuống', () => {
    const s = newGame(4, V02);
    own(s, 19, 'p1', 2); // 200 + 2×100
    own(s, 1, 'p1'); // 60
    expect(landTaxDue(s, 'p1')).toBe(46);
    expect(landTaxDue(s, 'p2')).toBe(0);
  });

  it('đếm riêng từng người; lần qua thứ 5 thì nộp ngay, trước khi xử lý ô dừng chân', () => {
    const s = newGame(4, V02);
    const id = seatId(s, 0);
    own(s, 39, id); // thuế 40
    player(s, id).goPasses = 3;
    player(s, id).position = 38;
    s.riggedDice.push(1, 2); // 38 → 1 (đất trống): lần qua thứ 4, chưa nộp
    let r = run(s, { type: 'ROLL', playerId: id });
    expect(player(r.state, id).goPasses).toBe(4);
    expect(ofType(r.events, 'PAID').filter((e) => e.payload.reason === 'land_tax')).toHaveLength(0);
    const s2 = r.state;
    s2.phase = 'AWAIT_ROLL';
    player(s2, id).position = 38;
    s2.riggedDice.push(2, 5); // 38 → 5: lần qua thứ 5 → nộp 40, rồi mới tới ô Bến xe
    r = run(s2, { type: 'ROLL', playerId: id });
    const types = r.events.map((e) => e.type);
    const tax = ofType(r.events, 'PAID').find((e) => e.payload.reason === 'land_tax')!;
    expect(tax.payload.amount).toBe(40);
    expect(types.indexOf('PASSED_GO')).toBeLessThan(types.lastIndexOf('PAID'));
    expect(r.state.phase).toBe('AWAIT_BUY_DECISION');
    expect(ofType(r.events, 'PASSED_GO')[0]!.payload.count).toBe(5);
    // người khác không bị thu
    expect(r.state.players.filter((p) => p.id !== id).every((p) => p.cash === 1500)).toBe(true);
  });

  it('land_tax_go_passes = 0 thì không thu', () => {
    const s = newGame(4, { ...V02, land_tax_go_passes: 0 });
    const id = seatId(s, 0);
    own(s, 39, id);
    player(s, id).goPasses = 4;
    player(s, id).position = 38;
    s.riggedDice.push(2, 5);
    const r = run(s, { type: 'ROLL', playerId: id });
    expect(ofType(r.events, 'PAID').filter((e) => e.payload.reason === 'land_tax')).toHaveLength(0);
  });

  it('không đủ tiền nộp thuế thì vỡ nợ như R-12; phá sản thì lượt chuyển sang người kế', () => {
    const s = newGame(3, { ...V02, land_tax_rate: 1 });
    const [a, b, c] = s.players.map((p) => p.id) as [string, string, string];
    own(s, 1, a); // thuế 60
    player(s, a).cash = 0;
    player(s, a).goPasses = 4;
    player(s, a).position = 38;
    s.riggedDice.push(2, 5); // nhận 200 qua Xuất phát, thuế 60 → vẫn trả được
    let r = run(s, { type: 'ROLL', playerId: a });
    expect(player(r.state, a).cash).toBe(140);

    const s2 = newGame(3, { ...V02, land_tax_rate: 5, pass_go_bonus: 0 });
    own(s2, 1, a); // thuế 300
    player(s2, a).cash = 10;
    player(s2, a).goPasses = 4;
    player(s2, a).position = 38;
    s2.riggedDice.push(2, 5);
    r = run(s2, { type: 'ROLL', playerId: a });
    expect(r.state.phase).toBe('DEBT_RESOLUTION');
    expect(r.state.debt).toMatchObject({ debtorId: a, amount: 300, reason: 'land_tax' });
    r = run(
      r.state,
      { type: 'CHOOSE_DISTRESS_TILE', playerId: a, tileIndex: 1 },
      { type: 'SUBMIT_BID', playerId: b, amount: 0 },
      { type: 'SUBMIT_BID', playerId: c, amount: 0 },
    );
    expect(player(r.state, a).alive).toBe(false);
    expect(r.state.phase).toBe('AWAIT_ROLL');
    expect(r.state.players[r.state.activeSeat]!.id).toBe(b);
  });
});

describe('R-07 v0.2: phần nhà trong giá mua lại nhân cùng hệ số với đất', () => {
  it('ô 200 có 3 nhà (100/nhà): lần đầu 1.000, lần 2 1.500, lần 3 2.000', () => {
    const s = newGame(4, { buyout_houses_scaled: true });
    own(s, 19, 'p2', 3);
    const prices = [0, 1, 2].map((k) => {
      s.tiles[19]!.buyoutCount = k;
      return buyoutPrice(s, 19);
    });
    expect(prices).toEqual([1000, 1500, 2000]);
  });

  it('ô chưa có nhà thì như v0.1: 400 / 600 / 800', () => {
    const s = newGame(4, { buyout_houses_scaled: true });
    own(s, 19, 'p2');
    const prices = [0, 1, 2].map((k) => {
      s.tiles[19]!.buyoutCount = k;
      return buyoutPrice(s, 19);
    });
    expect(prices).toEqual([400, 600, 800]);
  });
});
