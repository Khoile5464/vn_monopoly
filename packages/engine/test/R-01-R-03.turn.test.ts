import { describe, expect, it } from 'vitest';
import { createGame, legalActions } from '../src';
import { board, cards, expectError, newGame, rules, run, seatId, types } from './helpers';

describe('R-01 thiết lập ván', () => {
  it('cùng seed thì cùng thứ tự đi và cùng xúc xắc', () => {
    const a = newGame(5, {}, 'seed-x');
    const b = newGame(5, {}, 'seed-x');
    expect(a.players.map((p) => p.id)).toEqual(b.players.map((p) => p.id));
    const ra = run(a, { type: 'ROLL', playerId: seatId(a, 0) });
    const rb = run(b, { type: 'ROLL', playerId: seatId(b, 0) });
    expect(ra.events).toEqual(rb.events);
  });

  it('seed khác cho thứ tự khác (ít nhất một trong vài seed)', () => {
    const orders = new Set(
      ['a', 'b', 'c', 'd', 'e'].map((s) =>
        newGame(6, {}, s)
          .players.map((p) => p.id)
          .join(),
      ),
    );
    expect(orders.size).toBeGreaterThan(1);
  });

  it('mỗi người nhận starting_cash; số người ngoài 3–6 bị từ chối', () => {
    const s = newGame(3);
    expect(s.players.every((p) => p.cash === rules.starting_cash)).toBe(true);
    const seats = (n: number) =>
      Array.from({ length: n }, (_, i) => ({ id: `x${i}`, name: 'x', isBot: false }));
    expect(() => createGame(rules, board, cards, seats(2), 's')).toThrow();
    expect(() => createGame(rules, board, cards, seats(7), 's')).toThrow();
  });
});

describe('R-03 trình tự lượt', () => {
  it('đi qua Xuất phát nhận pass_go_bonus', () => {
    const s = newGame();
    const p = s.players[0]!;
    p.position = 38;
    s.riggedDice.push(1, 3); // 38 → 2 (Khí vận ở ô 2 — chỉ cần kiểm tiền thưởng)
    const r = run(s, { type: 'ROLL', playerId: p.id });
    expect(types(r.events)).toContain('PASSED_GO');
  });

  it('gieo đôi được thêm lượt; không đôi thì sang người kế', () => {
    const s = newGame();
    const id = seatId(s, 0);
    s.riggedDice.push(3, 3); // 0 → 6 (đất trống)
    let r = run(s, { type: 'ROLL', playerId: id }, { type: 'DECLINE', playerId: id });
    // đấu giá: mọi người bỏ qua
    r = run(
      r.state,
      ...r.state.players.map((p) => ({ type: 'SUBMIT_BID' as const, playerId: p.id, amount: 0 })),
    );
    r = run(r.state, { type: 'END_TURN', playerId: id });
    expect(r.state.activeSeat).toBe(0);
    expect(r.state.phase).toBe('AWAIT_ROLL');
    r.state.riggedDice.push(1, 2); // 6 → 9
    r = run(
      r.state,
      { type: 'ROLL', playerId: id },
      { type: 'BUY', playerId: id },
      { type: 'END_TURN', playerId: id },
    );
    expect(r.state.activeSeat).toBe(1);
  });

  it('ra đôi 3 lần liền thì vào tù ngay, không xử lý ô', () => {
    let s = newGame();
    const id = seatId(s, 0);
    s.riggedDice.push(1, 1, 1, 1, 1, 1);
    // Mỗi lần gieo đôi 1+1 từ ô 18 rơi vào Bãi đỗ xe (ô 20), không có gì xảy ra.
    s.players[0]!.position = 18;
    s = run(s, { type: 'ROLL', playerId: id }, { type: 'END_TURN', playerId: id }).state;
    s.players[0]!.position = 18;
    s = run(s, { type: 'ROLL', playerId: id }, { type: 'END_TURN', playerId: id }).state;
    s.players[0]!.position = 18;
    const r = run(s, { type: 'ROLL', playerId: id });
    expect(types(r.events)).toContain('WENT_TO_JAIL');
    expect(types(r.events)).not.toContain('MOVED');
    expect(r.state.players[0]!.inJail).toBe(true);
    const end = run(r.state, { type: 'END_TURN', playerId: id });
    expect(end.state.activeSeat).toBe(1);
  });

  it('chỉ người đang đi được gieo; action sai pha bị từ chối có mã', () => {
    const s = newGame();
    expect(expectError(s, { type: 'ROLL', playerId: seatId(s, 1) })).toBe('NOT_YOUR_TURN');
    expect(expectError(s, { type: 'BUY', playerId: seatId(s, 0) })).toBe('WRONG_PHASE');
    expect(expectError(s, { type: 'ROLL', playerId: 'nobody' })).toBe('UNKNOWN_PLAYER');
    expect(legalActions(s, seatId(s, 1))).toEqual([]);
  });
});

describe('R-01 (RC-1) bù theo thứ tự đi', () => {
  it('ghế thứ i nhận thêm i × seat_bonus', () => {
    const s = newGame(4, { seat_bonus: 50 });
    expect(s.players.map((p) => p.cash)).toEqual([1500, 1550, 1600, 1650]);
  });
});
