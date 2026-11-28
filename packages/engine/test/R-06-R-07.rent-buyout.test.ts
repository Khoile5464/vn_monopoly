import { describe, expect, it } from 'vitest';
import { buyoutPrice, legalActions, rentFor } from '../src';
import { aimAt, newGame, ofType, own, player, run, seatId } from './helpers';

// Ô 19 Thanh Hoá (cam): giá gốc 200, giá xây 100, thuê [16, 80, 220, 600, 800, 1000].
const T200 = 19;

describe('R-06 tiền thuê', () => {
  it('đủ bộ màu và ô chưa xây thì ×2; có nhà theo bảng', () => {
    const s = newGame();
    own(s, 16, 'p2');
    own(s, 18, 'p2');
    expect(rentFor(s, T200, 7)).toBe(0); // chưa có chủ
    own(s, T200, 'p2');
    expect(rentFor(s, T200, 7)).toBe(32);
    own(s, 16, 'p3');
    expect(rentFor(s, T200, 7)).toBe(16);
    own(s, T200, 'p2', 3);
    expect(rentFor(s, T200, 7)).toBe(600);
  });

  it('bến xe 25/50/100/200; công ty 4× hoặc 10× xúc xắc', () => {
    const s = newGame();
    own(s, 5, 'p2');
    expect(rentFor(s, 5, 0)).toBe(25);
    own(s, 15, 'p2');
    own(s, 25, 'p2');
    expect(rentFor(s, 5, 0)).toBe(100);
    own(s, 35, 'p2');
    expect(rentFor(s, 5, 0)).toBe(200);
    own(s, 12, 'p3');
    expect(rentFor(s, 12, 9)).toBe(36);
    own(s, 28, 'p3');
    expect(rentFor(s, 12, 9)).toBe(90);
  });

  it('tiền thuê không đổi khi k > 0 (theo giá gốc, không theo giá mua lại)', () => {
    const s = newGame();
    own(s, T200, 'p2', 0, 0);
    const before = rentFor(s, T200, 0);
    own(s, T200, 'p2', 0, 3);
    expect(rentFor(s, T200, 0)).toBe(before);
  });

  it('chủ đất đang ở tù vẫn thu tiền thuê', () => {
    const s = newGame();
    const payer = seatId(s, 0);
    const owner = seatId(s, 1);
    own(s, T200, owner);
    player(s, owner).inJail = true;
    aimAt(s, T200);
    const r = run(s, { type: 'ROLL', playerId: payer });
    expect(player(r.state, owner).cash).toBe(1516);
  });
});

describe('R-07 mua lại bắt buộc', () => {
  it('bảng ví dụ: 400 / 600 / 800 / 1.000 (ô 200, chưa xây); có 2 nhà: 600 / 800 / 1.000 / 1.200', () => {
    const s = newGame();
    own(s, T200, 'p2');
    const prices = [0, 1, 2, 3].map((k) => {
      s.tiles[T200]!.buyoutCount = k;
      return buyoutPrice(s, T200);
    });
    expect(prices).toEqual([400, 600, 800, 1000]);
    s.tiles[T200]!.houses = 2;
    const withHouses = [0, 1, 2, 3].map((k) => {
      s.tiles[T200]!.buyoutCount = k;
      return buyoutPrice(s, T200);
    });
    expect(withHouses).toEqual([600, 800, 1000, 1200]);
  });

  it('sau khi trả thuê được ép mua; người bán nhận đủ, không thuế; k tăng; nhà đi theo đất', () => {
    const s = newGame();
    const buyer = seatId(s, 0);
    const seller = seatId(s, 1);
    own(s, T200, seller, 1);
    aimAt(s, T200);
    let r = run(s, { type: 'ROLL', playerId: buyer });
    expect(r.state.phase).toBe('AWAIT_BUYOUT_DECISION');
    expect(r.state.pendingBuyout).toEqual({ tileIndex: T200, price: 500 });
    r = run(r.state, { type: 'BUYOUT', playerId: buyer });
    const t = r.state.tiles[T200]!;
    expect(t).toMatchObject({ ownerId: buyer, houses: 1, buyoutCount: 1, prevOwnerId: seller });
    expect(player(r.state, seller).cash).toBe(1500 + 80 + 500);
    expect(player(r.state, buyer).cash).toBe(1500 - 80 - 500);
    expect(ofType(r.events, 'BUYOUT')[0]!.payload).toMatchObject({
      price: 500,
      k: 0,
      reclaim: false,
    });
  });

  it('bến xe và công ty bị mua lại bắt buộc được', () => {
    const s = newGame();
    own(s, 5, seatId(s, 1));
    aimAt(s, 5);
    const r = run(s, { type: 'ROLL', playerId: seatId(s, 0) });
    expect(r.state.pendingBuyout).toEqual({ tileIndex: 5, price: 400 });
  });

  it('ô có khách sạn không có action BUYOUT', () => {
    const s = newGame();
    player(s, seatId(s, 0)).cash = 100000;
    own(s, T200, seatId(s, 1), 5);
    aimAt(s, T200);
    const r = run(s, { type: 'ROLL', playerId: seatId(s, 0) });
    expect(r.state.phase).toBe('BUILD_PHASE');
    expect(legalActions(r.state, seatId(s, 0)).some((a) => a.type === 'BUYOUT')).toBe(false);
  });

  it('hotel_blocks_buyout = false thì khách sạn cũng mua lại được', () => {
    const s = newGame(4, { hotel_blocks_buyout: false });
    player(s, seatId(s, 0)).cash = 100000;
    own(s, T200, seatId(s, 1), 5);
    aimAt(s, T200);
    const r = run(s, { type: 'ROLL', playerId: seatId(s, 0) });
    expect(r.state.pendingBuyout!.price).toBe(400 + 500);
  });

  it('thiếu tiền mặt thì không có quyết định mua lại (không được bán nhà để gom tiền)', () => {
    const s = newGame();
    player(s, seatId(s, 0)).cash = 300;
    own(s, T200, seatId(s, 1));
    aimAt(s, T200);
    const r = run(s, { type: 'ROLL', playerId: seatId(s, 0) });
    expect(r.state.phase).toBe('BUILD_PHASE');
  });

  it('giành ngược về chủ cũ được đánh dấu reclaim; mất một ô thì mất trọn nhóm màu', () => {
    const s = newGame();
    const a = seatId(s, 0);
    const b = seatId(s, 1);
    own(s, 16, b);
    own(s, 18, b);
    own(s, T200, b, 0, 1);
    s.tiles[T200]!.prevOwnerId = a;
    aimAt(s, T200);
    const r = run(s, { type: 'ROLL', playerId: a }, { type: 'BUYOUT', playerId: a });
    expect(ofType(r.events, 'BUYOUT')[0]!.payload.reclaim).toBe(true);
    expect(r.state.monopolies.orange).toBeNull();
    expect(rentFor(r.state, 16, 0)).toBe(14);
  });
});

describe('R-06 v0.3: đủ bộ màu thì mọi ô thuê ×2, kể cả ô có nhà', () => {
  it('monopoly_rent_all = true', () => {
    const s = newGame(4, { monopoly_rent_all: true });
    own(s, 16, 'p2');
    own(s, 18, 'p2');
    own(s, 19, 'p2', 3);
    expect(rentFor(s, 19, 0)).toBe(1200);
    expect(rentFor(s, 16, 0)).toBe(28);
    own(s, 16, 'p3');
    expect(rentFor(s, 19, 0)).toBe(600);
  });

  it('monopoly_rent_all = false (v0.1, v0.2): ô có nhà không nhân', () => {
    const s = newGame(4);
    own(s, 16, 'p2');
    own(s, 18, 'p2');
    own(s, 19, 'p2', 3);
    expect(rentFor(s, 19, 0)).toBe(600);
  });
});
