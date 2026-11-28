import { describe, expect, it } from 'vitest';
import { legalActions } from '../src';
import type { GameState } from '../src';
import { aimAt, expectError, newGame, ofType, own, player, run, seatId, types } from './helpers';

function buildPhase(s: GameState): GameState {
  // Đưa người đang đi tới Bãi đỗ xe (ô 20) để vào giai đoạn xây dựng.
  aimAt(s, 20);
  return run(s, { type: 'ROLL', playerId: seatId(s, 0) }).state;
}

describe('R-10 độc quyền và xây nhà', () => {
  it('không đủ bộ thì không xây được', () => {
    const s = newGame();
    own(s, 1, seatId(s, 0));
    const b = buildPhase(s);
    expect(legalActions(b, seatId(s, 0)).map((a) => a.type)).toEqual(['END_TURN']);
  });

  it('xây đều và bán đều; 4 nhà + 1 lần xây = khách sạn', () => {
    const s = newGame();
    const id = seatId(s, 0);
    own(s, 1, id);
    own(s, 3, id);
    let b = buildPhase(s);
    b = run(b, { type: 'BUILD', playerId: id, tileIndex: 1 }).state;
    expect(expectError(b, { type: 'BUILD', playerId: id, tileIndex: 1 })).toBe('INVALID_TILE');
    for (let i = 0; i < 4; i++) {
      b = run(
        b,
        { type: 'BUILD', playerId: id, tileIndex: 3 },
        { type: 'BUILD', playerId: id, tileIndex: 1 },
      ).state;
    }
    b = run(b, { type: 'BUILD', playerId: id, tileIndex: 3 }).state;
    expect(b.tiles[1]!.houses).toBe(5);
    expect(b.tiles[3]!.houses).toBe(5);
    expect(player(b, id).cash).toBe(1500 - 10 * 50);
    expect(expectError(b, { type: 'BUILD', playerId: id, tileIndex: 1 })).toBe('INVALID_TILE');
    b = run(b, { type: 'SELL_HOUSE', playerId: id, tileIndex: 1 }).state;
    expect(expectError(b, { type: 'SELL_HOUSE', playerId: id, tileIndex: 1 })).toBe('INVALID_TILE');
    expect(player(b, id).cash).toBe(1500 - 500 + 25);
  });

  it('mất bộ thì không xây thêm nhưng nhà cũ vẫn thu thuê theo số nhà', () => {
    const s = newGame();
    const id = seatId(s, 0);
    own(s, 1, id, 2);
    own(s, 3, seatId(s, 1));
    const b = buildPhase(s);
    expect(legalActions(b, id).some((a) => a.type === 'BUILD')).toBe(false);
    expect(legalActions(b, id).some((a) => a.type === 'SELL_HOUSE')).toBe(true);
  });
});

describe('R-11 ô đặc biệt và nhà tù', () => {
  it('ô thuế nộp cho ngân hàng', () => {
    const s = newGame();
    aimAt(s, 38);
    const r = run(s, { type: 'ROLL', playerId: seatId(s, 0) });
    expect(player(r.state, seatId(s, 0)).cash).toBe(1400);
  });

  it('ô Vào tù: vào tù, không nhận tiền qua Xuất phát, mất lượt đôi', () => {
    const s = newGame();
    s.players[0]!.position = 28;
    s.riggedDice.push(1, 1);
    const r = run(s, { type: 'ROLL', playerId: seatId(s, 0) });
    expect(r.state.players[0]).toMatchObject({ position: 10, inJail: true });
    expect(r.state.turn.extraTurn).toBe(false);
  });

  it('ra tù bằng nộp phạt, bằng thẻ, bằng đôi, hoặc bị buộc nộp ở lượt thứ 3', () => {
    const base = newGame();
    const id = seatId(base, 0);
    Object.assign(base.players[0]!, { position: 10, inJail: true });

    const fine = run(base, { type: 'PAY_JAIL', playerId: id }).state;
    expect(fine.players[0]!.inJail).toBe(false);
    expect(fine.players[0]!.cash).toBe(1450);

    const withCard = structuredClone(base);
    withCard.players[0]!.jailCards = ['ch_jail_free'];
    withCard.decks.chance.draw = withCard.decks.chance.draw.filter((c) => c !== 'ch_jail_free');
    const card = run(withCard, { type: 'USE_JAIL_CARD', playerId: id }).state;
    expect(card.players[0]!.inJail).toBe(false);
    expect(card.decks.chance.discard).toContain('ch_jail_free');

    const dbl = structuredClone(base);
    dbl.riggedDice.push(4, 4);
    const d = run(dbl, { type: 'ROLL', playerId: id });
    expect(types(d.events)).toContain('LEFT_JAIL');
    expect(d.state.turn.extraTurn).toBe(false);

    const third = structuredClone(base);
    third.players[0]!.jailTurns = 2;
    third.riggedDice.push(1, 2);
    const t = run(third, { type: 'ROLL', playerId: id });
    expect(ofType(t.events, 'LEFT_JAIL')[0]!.payload.method).toBe('forced_fine');
    expect(t.state.players[0]!.position).toBe(13);
  });

  it('thẻ "đi tới Xuất phát" nhận thưởng; thẻ bến xe gần nhất trả gấp đôi', () => {
    const s = newGame();
    s.decks.chance.draw = [
      'ch_to_go',
      'ch_station_a',
      ...s.decks.chance.draw.filter((c) => c !== 'ch_to_go' && c !== 'ch_station_a'),
    ];
    aimAt(s, 7);
    let r = run(s, { type: 'ROLL', playerId: seatId(s, 0) });
    expect(r.state.players[0]!.position).toBe(0);
    expect(r.state.players[0]!.cash).toBe(1700);
    r = run(r.state, { type: 'END_TURN', playerId: seatId(s, 0) });
    own(r.state, 15, seatId(s, 0));
    r.state.players[1]!.position = 2;
    r.state.riggedDice.push(2, 3); // 2 → 7 Cơ hội → bến xe 15
    r = run(r.state, { type: 'ROLL', playerId: seatId(s, 1) });
    expect(ofType(r.events, 'RENT_PAID')[0]!.payload.amount).toBe(50);
  });

  it('thẻ sinh nhật thu của mỗi người; thẻ chủ tịch trả mỗi người', () => {
    const s = newGame();
    s.decks.community.draw = [
      'kv_birthday',
      ...s.decks.community.draw.filter((c) => c !== 'kv_birthday'),
    ];
    aimAt(s, 17);
    const r = run(s, { type: 'ROLL', playerId: seatId(s, 0) });
    expect(r.state.players.map((p) => p.cash)).toEqual([1530, 1490, 1490, 1490]);
  });
});
