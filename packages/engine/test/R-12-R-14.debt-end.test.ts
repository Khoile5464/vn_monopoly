import { describe, expect, it } from 'vitest';
import { legalActions, netWorth } from '../src';
import type { GameState } from '../src';
import { aimAt, expectError, newGame, ofType, own, player, run, seatId } from './helpers';

const T200 = 19;

/** Người ghế 0 dừng ở ô thuế tài sản (100) với `cash` tiền mặt → vỡ nợ. */
function inDebt(cash: number, setup: (s: GameState, debtor: string) => void): GameState {
  const s = newGame();
  const id = seatId(s, 0);
  player(s, id).cash = cash;
  setup(s, id);
  aimAt(s, 38);
  return run(s, { type: 'ROLL', playerId: id }).state;
}

describe('R-12 vỡ nợ và bán tháo', () => {
  it('vào DEBT_RESOLUTION, chỉ được bán nhà hoặc chọn ô không có nhà', () => {
    const s = inDebt(50, (st, id) => {
      own(st, 1, id, 1);
      own(st, 3, id, 1);
      own(st, T200, id);
    });
    expect(s.phase).toBe('DEBT_RESOLUTION');
    const types = legalActions(s, s.players[0]!.id).map(
      (a) => `${a.type}:${'tileIndex' in a ? a.tileIndex : ''}`,
    );
    expect(types.sort()).toEqual(
      ['CHOOSE_DISTRESS_TILE:19', 'SELL_HOUSE:1', 'SELL_HOUSE:3'].sort(),
    );
  });

  it('người nợ không được ra giá; đủ tiền thì trả nợ và đi tiếp', () => {
    const s = inDebt(50, (st, id) => own(st, T200, id));
    const debtor = s.players[0]!.id;
    const a = run(s, { type: 'CHOOSE_DISTRESS_TILE', playerId: debtor, tileIndex: T200 }).state;
    expect(a.auction!.eligible).not.toContain(debtor);
    expect(a.auction!.minBid).toBe(100);
    expect(expectError(a, { type: 'SUBMIT_BID', playerId: debtor, amount: 500 })).toBe(
      'NOT_YOUR_TURN',
    );
    const [, b, c, d] = a.players.map((p) => p.id) as [string, string, string, string];
    const r = run(
      a,
      { type: 'SUBMIT_BID', playerId: b, amount: 100 },
      { type: 'SUBMIT_BID', playerId: c, amount: 180 },
      { type: 'SUBMIT_BID', playerId: d, amount: 0 },
    );
    expect(r.state.tiles[T200]).toMatchObject({ ownerId: c, prevOwnerId: debtor });
    expect(player(r.state, debtor).cash).toBe(50 + 180 - 100);
    expect(r.state.phase).toBe('BUILD_PHASE');
  });

  it('không ai đạt giá sàn: ngân hàng mua đúng giá sàn, ô về trống, k về 0', () => {
    const s = inDebt(50, (st, id) => own(st, T200, id, 0, 3));
    const debtor = s.players[0]!.id;
    let r = run(s, { type: 'CHOOSE_DISTRESS_TILE', playerId: debtor, tileIndex: T200 });
    r = run(
      r.state,
      ...r.state.auction!.eligible.map((id) => ({
        type: 'SUBMIT_BID' as const,
        playerId: id,
        amount: 0,
      })),
    );
    expect(ofType(r.events, 'BANK_BOUGHT')[0]!.payload.price).toBe(100);
    expect(r.state.tiles[T200]).toMatchObject({ ownerId: null, buyoutCount: 0, prevOwnerId: null });
    expect(player(r.state, debtor).cash).toBe(50);
  });

  it('ví dụ bong bóng vỡ: A 200 → B 400 → C 600 → D 800 → bán tháo, ngân hàng mua 100', () => {
    let s = newGame(4, { starting_cash: 5000 });
    const [A, B, C, D] = s.players.map((p) => p.id) as [string, string, string, string];
    const cash0 = 5000;
    // A mua đất trống
    aimAt(s, T200);
    s = run(
      s,
      { type: 'ROLL', playerId: A },
      { type: 'BUY', playerId: A },
      { type: 'END_TURN', playerId: A },
    ).state;
    // B, C, D lần lượt dừng chân và mua lại
    for (const id of [B, C, D]) {
      aimAt(s, T200);
      s = run(
        s,
        { type: 'ROLL', playerId: id },
        { type: 'BUYOUT', playerId: id },
        { type: 'END_TURN', playerId: id },
      ).state;
    }
    const rent = 16;
    expect(player(s, A).cash).toBe(cash0 - 200 + rent + 400);
    expect(player(s, B).cash).toBe(cash0 - rent - 400 + rent + 600);
    expect(player(s, C).cash).toBe(cash0 - rent - 600 + rent + 800);
    expect(player(s, D).cash).toBe(cash0 - rent - 800);
    expect(s.tiles[T200]!.buyoutCount).toBe(3);
    // D vỡ nợ, bán tháo; không ai trả quá sàn 100
    player(s, D).cash = 0;
    s.activeSeat = 3;
    s.phase = 'AWAIT_ROLL';
    aimAt(s, 38);
    let r = run(
      s,
      { type: 'ROLL', playerId: D },
      { type: 'CHOOSE_DISTRESS_TILE', playerId: D, tileIndex: T200 },
    );
    r = run(
      r.state,
      ...[A, B, C].map((id) => ({ type: 'SUBMIT_BID' as const, playerId: id, amount: 0 })),
    );
    expect(ofType(r.events, 'BANK_BOUGHT')[0]!.payload.price).toBe(100);
    // D đã trả 800 cho ô và nhận lại 100 → mất 700
  });
});

describe('R-13 phá sản', () => {
  it('hết đất mà vẫn thiếu: giao toàn bộ tiền cho chủ nợ và rời ván', () => {
    const s = newGame();
    const debtor = seatId(s, 0);
    const owner = seatId(s, 1);
    player(s, debtor).cash = 100;
    own(s, 39, owner, 3); // thuê 1.400
    aimAt(s, 39);
    const r = run(s, { type: 'ROLL', playerId: debtor });
    expect(ofType(r.events, 'BANKRUPT')[0]!.payload).toMatchObject({
      playerId: debtor,
      cashTransferred: 100,
    });
    expect(player(r.state, owner).cash).toBe(1600);
    expect(player(r.state, debtor).alive).toBe(false);
    expect(r.state.activeSeat).toBe(1);
  });

  it('người cuối cùng còn trong ván thắng', () => {
    const s = newGame(3);
    const [a, b, c] = s.players.map((p) => p.id) as [string, string, string];
    player(s, b).alive = false;
    player(s, a).cash = 10;
    own(s, 39, c, 3);
    aimAt(s, 39);
    const r = run(s, { type: 'ROLL', playerId: a });
    expect(r.state.phase).toBe('GAME_OVER');
    expect(r.state.winner).toBe(c);
    expect(ofType(r.events, 'GAME_OVER')[0]!.payload.reason).toBe('last_standing');
  });
});

describe('R-14 kết thúc ván', () => {
  it('hết max_rounds: xếp theo tài sản ròng = tiền + giá gốc đất + giá xây (không dùng giá mua lại)', () => {
    let s = newGame(3, { max_rounds: 1 });
    const [a, b, c] = s.players.map((p) => p.id) as [string, string, string];
    own(s, 39, c, 2, 5); // 400 + 2×200 = 800, k = 5 không ảnh hưởng
    expect(netWorth(s, c)).toBe(1500 + 800);
    for (const id of [a, b, c]) {
      aimAt(s, 20);
      s = run(s, { type: 'ROLL', playerId: id }, { type: 'END_TURN', playerId: id }).state;
    }
    expect(s.phase).toBe('GAME_OVER');
    expect(s.winner).toBe(c);
  });
});
