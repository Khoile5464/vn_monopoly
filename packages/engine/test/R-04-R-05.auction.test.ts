import { describe, expect, it } from 'vitest';
import { legalActions, viewFor } from '../src';
import { aimAt, expectError, newGame, ofType, player, run, seatId } from './helpers';

const TILE = 39; // TP. HCM, giá 400 → giá tối thiểu 40

function declined(n = 4, overrides = {}) {
  const s = newGame(n, overrides);
  aimAt(s, TILE);
  const id = seatId(s, 0);
  return run(s, { type: 'ROLL', playerId: id }, { type: 'DECLINE', playerId: id }).state;
}

describe('R-04 dừng ở đất trống', () => {
  it('mua với giá gốc', () => {
    const s = newGame();
    aimAt(s, TILE);
    const id = seatId(s, 0);
    const r = run(s, { type: 'ROLL', playerId: id }, { type: 'BUY', playerId: id });
    expect(r.state.tiles[TILE]!.ownerId).toBe(id);
    expect(player(r.state, id).cash).toBe(1500 - 400);
  });

  it('không đủ tiền thì không có action BUY, chỉ DECLINE', () => {
    const s = newGame();
    s.players[0]!.cash = 100;
    aimAt(s, TILE);
    const r = run(s, { type: 'ROLL', playerId: seatId(s, 0) });
    expect(legalActions(r.state, seatId(s, 0)).map((a) => a.type)).toEqual(['DECLINE']);
    expect(expectError(r.state, { type: 'BUY', playerId: seatId(s, 0) })).toBe('INSUFFICIENT_CASH');
  });

  it('auction_on_decline = false: từ chối thì ô vẫn trống', () => {
    const s = declined(4, { auction_on_decline: false });
    expect(s.phase).toBe('BUILD_PHASE');
    expect(s.tiles[TILE]!.ownerId).toBeNull();
  });
});

describe('R-05 đấu giá úp', () => {
  it('mọi người còn trong ván (kể cả người từ chối) được ra giá', () => {
    const s = declined();
    expect(s.phase).toBe('AUCTION_BIDDING');
    expect(s.auction!.eligible).toHaveLength(4);
    expect(s.auction!.minBid).toBe(40);
  });

  it('giá dưới mức tối thiểu hoặc vượt tiền mặt bị từ chối; giá đã nộp không sửa được', () => {
    const s = declined();
    const id = seatId(s, 1);
    expect(expectError(s, { type: 'SUBMIT_BID', playerId: id, amount: 39 })).toBe('INVALID_BID');
    expect(expectError(s, { type: 'SUBMIT_BID', playerId: id, amount: 1501 })).toBe('INVALID_BID');
    expect(expectError(s, { type: 'SUBMIT_BID', playerId: id, amount: 50.5 })).toBe('INVALID_BID');
    const after = run(s, { type: 'SUBMIT_BID', playerId: id, amount: 100 }).state;
    expect(expectError(after, { type: 'SUBMIT_BID', playerId: id, amount: 200 })).toBe(
      'ALREADY_BID',
    );
  });

  it('viewFor không lộ giá người khác trước khi lật', () => {
    const s = run(declined(), { type: 'SUBMIT_BID', playerId: 'p1', amount: 777 }).state;
    const v2 = viewFor(s, 'p2');
    expect(v2.auction!.bids).toEqual({});
    expect(v2.auction!.submitted).toEqual(['p1']);
    expect(JSON.stringify(v2)).not.toContain('777');
    expect(viewFor(s, 'p1').auction!.bids).toEqual({ p1: 777 });
    expect(viewFor(s, 'spectator').auction!.bids).toEqual({});
    expect('rng' in viewFor(s, 'p1')).toBe(false);
  });

  it('giá cao nhất thắng, trả đúng giá mình ghi cho ngân hàng; người từ chối có thể mua rẻ hơn', () => {
    const s = declined();
    const [a, b, c, d] = s.players.map((p) => p.id) as [string, string, string, string];
    const r = run(
      s,
      { type: 'SUBMIT_BID', playerId: a, amount: 250 },
      { type: 'SUBMIT_BID', playerId: b, amount: 200 },
      { type: 'SUBMIT_BID', playerId: c, amount: 0 },
      { type: 'SUBMIT_BID', playerId: d, amount: 41 },
    );
    expect(ofType(r.events, 'AUCTION_REVEALED')[0]!.payload.bids).toEqual({
      [a]: 250,
      [b]: 200,
      [c]: 0,
      [d]: 41,
    });
    expect(r.state.tiles[TILE]!.ownerId).toBe(a);
    expect(player(r.state, a).cash).toBe(1250);
    expect(player(r.state, b).cash).toBe(1500);
    expect(r.state.phase).toBe('BUILD_PHASE');
  });

  it('hoà: người hoà ra giá lại (không thấp hơn giá cũ); vẫn hoà thì người gần nhất sau người đang đi thắng', () => {
    const s = declined();
    const [a, b, c, d] = s.players.map((p) => p.id) as [string, string, string, string];
    let r = run(
      s,
      { type: 'SUBMIT_BID', playerId: a, amount: 0 },
      { type: 'SUBMIT_BID', playerId: b, amount: 0 },
      { type: 'SUBMIT_BID', playerId: c, amount: 300 },
      { type: 'SUBMIT_BID', playerId: d, amount: 300 },
    );
    expect(r.state.auction!.round).toBe(1);
    expect(r.state.auction!.eligible).toEqual([c, d]);
    expect(expectError(r.state, { type: 'SUBMIT_BID', playerId: c, amount: 299 })).toBe(
      'INVALID_BID',
    );
    expect(expectError(r.state, { type: 'SUBMIT_BID', playerId: c, amount: 0 })).toBe(
      'INVALID_BID',
    );
    expect(expectError(r.state, { type: 'SUBMIT_BID', playerId: a, amount: 400 })).toBe(
      'NOT_YOUR_TURN',
    );
    r = run(
      r.state,
      { type: 'SUBMIT_BID', playerId: d, amount: 350 },
      { type: 'SUBMIT_BID', playerId: c, amount: 350 },
    );
    // người đang đi là ghế 0 (a); thứ tự sau a: b, c, d → c thắng
    const won = ofType(r.events, 'AUCTION_WON')[0]!;
    expect(won.payload).toMatchObject({ winnerId: c, price: 350, tieBreak: true });
  });

  it('không ai ra giá hợp lệ: ô vẫn chưa có chủ', () => {
    const s = declined();
    const r = run(
      s,
      ...s.players.map((p) => ({ type: 'SUBMIT_BID' as const, playerId: p.id, amount: 0 })),
    );
    expect(r.state.tiles[TILE]!.ownerId).toBeNull();
    expect(ofType(r.events, 'AUCTION_NO_SALE')).toHaveLength(1);
  });
});
