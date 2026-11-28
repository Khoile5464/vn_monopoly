import { describe, expect, it } from 'vitest';
import { aggregate, checkGate1, giniOf, ratioCI, wilson } from '../src';
import type { GameSummary } from '../src';

const game = (o: Partial<GameSummary>): GameSummary => ({
  players: 2,
  order: ['a', 'b'],
  winnerId: 'a',
  winnerSeat: 0,
  endReason: 'last_standing',
  rounds: 40,
  mostTilesAfterR10: null,
  netWorthLeaderAtR20: null,
  firstMonopoly: null,
  firstMonopolyRound: null,
  reclaims: 0,
  buyouts: 0,
  auctions: 0,
  auctionsSold: 0,
  distressSales: 0,
  bankBuys: 0,
  bankruptcies: 1,
  giniByRound: [0.1],
  ...o,
});

describe('metrics', () => {
  it('Gini: đều = 0, một người giữ hết = (n-1)/n', () => {
    expect(giniOf([5, 5, 5, 5])).toBe(0);
    expect(giniOf([0, 0, 0, 100])).toBeCloseTo(0.75);
  });

  it('Wilson và tỷ số có khoảng tin cậy hợp lý', () => {
    const w = wilson(50, 100);
    expect(w.value).toBe(0.5);
    expect(w.lo).toBeLessThan(0.5);
    expect(w.hi).toBeGreaterThan(0.5);
    expect(ratioCI(300, 200, 1000).value).toBe(1.5);
  });

  it('aggregate tính 6 chỉ số từ tóm tắt ván', () => {
    const games = [
      game({
        winnerId: 'a',
        winnerSeat: 0,
        mostTilesAfterR10: 'a',
        netWorthLeaderAtR20: 'b',
        firstMonopoly: 'b',
        firstMonopolyRound: 8,
        reclaims: 2,
      }),
      game({
        winnerId: 'a',
        winnerSeat: 0,
        mostTilesAfterR10: 'b',
        firstMonopoly: 'a',
        firstMonopolyRound: 12,
      }),
      game({ winnerId: 'b', winnerSeat: 1, endReason: 'max_rounds', rounds: 60 }),
    ];
    const m = aggregate(games);
    expect(m.m1_seatBias.firstOverLast.value).toBe(2);
    expect(m.m2_earlyLandLeader.winRate.value).toBe(0.5);
    expect(m.m3_firstMonopoly.winRate.value).toBe(0.5);
    expect(m.m4_reclaimsPerGame).toBeCloseTo(0.6667);
    expect(m.m5_length).toEqual({ earlyEndRate: 0.6667, medianRounds: 40 });
    expect(m.m5_comeback.rate.value).toBe(1);
    const gate = checkGate1(m);
    expect(gate.m1).toBe(false);
    expect(gate.m5).toBe(true);
  });
});
