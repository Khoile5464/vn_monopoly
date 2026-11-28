// 6 chỉ số cân bằng + Gini, tính từ nhật ký event. Cùng code cho ván bot và ván người thật (ADR-003/004).
import type { GameEvent, PlayerId } from '@diato/engine';

export interface GameSummary {
  players: number;
  order: PlayerId[];
  winnerId: PlayerId;
  winnerSeat: number;
  endReason: 'last_standing' | 'max_rounds';
  /** Vòng cuối cùng (vòng đang diễn ra lúc kết thúc). */
  rounds: number;
  /** Người duy nhất nhiều ô nhất sau vòng 10 (null nếu hoà hoặc ván kết thúc trước vòng 10). */
  mostTilesAfterR10: PlayerId | null;
  /** Người duy nhất dẫn đầu tài sản ròng sau vòng 20 (null nếu hoà hoặc ván kết thúc trước). */
  netWorthLeaderAtR20: PlayerId | null;
  /** Người đủ bộ màu đầu tiên. */
  firstMonopoly: PlayerId | null;
  firstMonopolyRound: number | null;
  /** Số lần đất bị giành ngược về chủ cũ (BUYOUT có reclaim). */
  reclaims: number;
  buyouts: number;
  auctions: number;
  auctionsSold: number;
  distressSales: number;
  bankBuys: number;
  bankruptcies: number;
  /** Gini của tài sản ròng mỗi vòng (người phá sản tính 0). */
  giniByRound: number[];
}

export interface Collector {
  onEvent(e: GameEvent): void;
  finish(): GameSummary;
}

export function createCollector(): Collector {
  let order: PlayerId[] = [];
  let winnerId: PlayerId | null = null;
  let endReason: GameSummary['endReason'] = 'max_rounds';
  let lastRound = 0;
  let mostTilesAfterR10: PlayerId | null = null;
  let netWorthLeaderAtR20: PlayerId | null = null;
  let firstMonopoly: PlayerId | null = null;
  let firstMonopolyRound: number | null = null;
  let reclaims = 0;
  let buyouts = 0;
  let auctions = 0;
  let auctionsSold = 0;
  let distressSales = 0;
  let bankBuys = 0;
  let bankruptcies = 0;
  const gini: number[] = [];
  return {
    onEvent(e) {
      lastRound = e.round;
      switch (e.type) {
        case 'GAME_STARTED':
          order = e.payload.order.slice();
          break;
        case 'MONOPOLY_FORMED':
          if (firstMonopoly === null) {
            firstMonopoly = e.payload.playerId;
            firstMonopolyRound = e.round;
          }
          break;
        case 'BUYOUT':
          buyouts++;
          if (e.payload.reclaim) reclaims++;
          break;
        case 'AUCTION_STARTED':
          if (e.payload.round === 0) {
            if (e.payload.kind === 'unowned') auctions++;
            else distressSales++;
          }
          break;
        case 'AUCTION_WON':
          if (e.payload.kind === 'unowned') auctionsSold++;
          break;
        case 'BANK_BOUGHT':
          bankBuys++;
          break;
        case 'BANKRUPT':
          bankruptcies++;
          break;
        case 'ROUND_ENDED': {
          const ps = e.payload.players;
          gini.push(giniOf(ps.map((p) => (p.alive ? p.netWorth : 0))));
          if (e.payload.round === 10) {
            const max = Math.max(...ps.filter((p) => p.alive).map((p) => p.tiles));
            const top = ps.filter((p) => p.alive && p.tiles === max);
            mostTilesAfterR10 = top.length === 1 ? top[0]!.id : null;
          }
          if (e.payload.round === 20) {
            const max = Math.max(...ps.filter((p) => p.alive).map((p) => p.netWorth));
            const top = ps.filter((p) => p.alive && p.netWorth === max);
            netWorthLeaderAtR20 = top.length === 1 ? top[0]!.id : null;
          }
          break;
        }
        case 'GAME_OVER':
          winnerId = e.payload.winnerId;
          endReason = e.payload.reason;
          break;
      }
    },
    finish() {
      if (winnerId === null) throw new Error('Ván chưa kết thúc (không có GAME_OVER)');
      return {
        players: order.length,
        order,
        winnerId,
        winnerSeat: order.indexOf(winnerId),
        endReason,
        rounds: lastRound,
        mostTilesAfterR10,
        netWorthLeaderAtR20,
        firstMonopoly,
        firstMonopolyRound,
        reclaims,
        buyouts,
        auctions,
        auctionsSold,
        distressSales,
        bankBuys,
        bankruptcies,
        giniByRound: gini,
      };
    },
  };
}

export function summarize(events: Iterable<GameEvent>): GameSummary {
  const c = createCollector();
  for (const e of events) c.onEvent(e);
  return c.finish();
}

/** Hệ số Gini (0 = đều tuyệt đối, 1 = một người giữ tất cả). */
export function giniOf(values: readonly number[]): number {
  const n = values.length;
  const sum = values.reduce((a, b) => a + b, 0);
  if (n === 0 || sum <= 0) return 0;
  const sorted = values.slice().sort((a, b) => a - b);
  let acc = 0;
  sorted.forEach((v, i) => {
    acc += (2 * (i + 1) - n - 1) * v;
  });
  return acc / (n * sum);
}

// ---------------------------------------------------------------------------------
// Tổng hợp
// ---------------------------------------------------------------------------------

export interface Interval {
  value: number;
  lo: number;
  hi: number;
}

export interface BalanceMetrics {
  games: number;
  players: number;
  /** 1. Lệch thứ tự đi. */
  m1_seatBias: { winRateBySeat: Interval[]; firstOverLast: Interval };
  /** 2. Thắng của người nhiều đất nhất sau vòng 10. */
  m2_earlyLandLeader: { winRate: Interval; gamesWithLeader: number; fair: number };
  /** 3. Thắng của người đủ bộ màu đầu tiên. */
  m3_firstMonopoly: { winRate: Interval; gamesWithMonopoly: number; medianRound: number | null };
  /** 4. Vòng mua đi mua lại: số lần giành ngược mỗi ván. */
  m4_reclaimsPerGame: number;
  /** 5. Lật ngược: người dẫn tài sản ròng ở vòng 20 KHÔNG thắng (bản 2: thay cho mục tiêu "kết thúc sớm"). */
  m5_comeback: { rate: Interval; gamesWithLeader: number };
  /** Độ dài ván (chỉ báo cáo, không còn là mục tiêu). */
  m5_length: { earlyEndRate: number; medianRounds: number };
  gini: Record<string, number>;
  extras: {
    buyoutsPerGame: number;
    auctionsPerGame: number;
    auctionSoldRate: number;
    distressSalesPerGame: number;
    bankBuysPerGame: number;
  };
}

export function aggregate(games: readonly GameSummary[]): BalanceMetrics {
  const n = games.length;
  if (n === 0) throw new Error('Không có ván nào');
  const players = games[0]!.players;
  if (games.some((g) => g.players !== players)) throw new Error('Các ván có số người khác nhau');

  const wins = new Array<number>(players).fill(0);
  for (const g of games) wins[g.winnerSeat]!++;
  const winRateBySeat = wins.map((w) => wilson(w, n));
  const firstOverLast = ratioCI(wins[0]!, wins[players - 1]!, n);

  const withLeader = games.filter((g) => g.mostTilesAfterR10 !== null);
  const leaderWins = withLeader.filter((g) => g.mostTilesAfterR10 === g.winnerId).length;

  const withMid = games.filter((g) => g.netWorthLeaderAtR20 !== null);
  const comebacks = withMid.filter((g) => g.netWorthLeaderAtR20 !== g.winnerId).length;

  const withMono = games.filter((g) => g.firstMonopoly !== null);
  const monoWins = withMono.filter((g) => g.firstMonopoly === g.winnerId).length;
  const monoRounds = withMono.map((g) => g.firstMonopolyRound!).sort((a, b) => a - b);

  const gini: Record<string, number> = {};
  for (const r of [5, 10, 20, 30, 40, 50, 60, 80]) {
    const vals = games.filter((g) => g.giniByRound.length >= r).map((g) => g.giniByRound[r - 1]!);
    if (vals.length >= Math.max(10, n * 0.05)) gini[`round${r}`] = round4(mean(vals));
  }
  gini.final = round4(mean(games.map((g) => g.giniByRound[g.giniByRound.length - 1] ?? 0)));

  return {
    games: n,
    players,
    m1_seatBias: { winRateBySeat, firstOverLast },
    m2_earlyLandLeader: {
      winRate: wilson(leaderWins, withLeader.length),
      gamesWithLeader: withLeader.length,
      fair: round4(1 / players),
    },
    m3_firstMonopoly: {
      winRate: wilson(monoWins, withMono.length),
      gamesWithMonopoly: withMono.length,
      medianRound: monoRounds.length ? median(monoRounds) : null,
    },
    m4_reclaimsPerGame: round4(mean(games.map((g) => g.reclaims))),
    m5_comeback: { rate: wilson(comebacks, withMid.length), gamesWithLeader: withMid.length },
    m5_length: {
      earlyEndRate: round4(games.filter((g) => g.endReason === 'last_standing').length / n),
      medianRounds: median(games.map((g) => g.rounds).sort((a, b) => a - b)),
    },
    gini,
    extras: {
      buyoutsPerGame: round4(mean(games.map((g) => g.buyouts))),
      auctionsPerGame: round4(mean(games.map((g) => g.auctions))),
      auctionSoldRate: round4(
        sum(games.map((g) => g.auctionsSold)) / Math.max(1, sum(games.map((g) => g.auctions))),
      ),
      distressSalesPerGame: round4(mean(games.map((g) => g.distressSales))),
      bankBuysPerGame: round4(mean(games.map((g) => g.bankBuys))),
    },
  };
}

// ---------------------------------------------------------------------------------
// Cổng 1: so với mục tiêu trong tài liệu thiết kế
// ---------------------------------------------------------------------------------

export interface Targets {
  m1: number;
  m2: number;
  m3: number;
  m4: number;
  /** Tỷ lệ lật ngược tối thiểu (tạm, chờ PO duyệt). */
  m5Comeback: number;
}

export function targetsFor(players: number): Targets {
  return {
    m1: players <= 4 ? 1.15 : 1.25,
    m2: 0.24,
    m3: 0.4,
    m4: 1.5,
    m5Comeback: 0.3,
  };
}

export interface GateCheck {
  m1: boolean;
  m2: boolean;
  m3: boolean;
  m4: boolean;
  m5: boolean;
  passed: number;
  /** Khoảng cách chuẩn hoá tới mục tiêu (0 = đạt hết) — để xếp hạng khi cùng số chỉ số đạt. */
  distance: number;
}

export function checkGate1(m: BalanceMetrics): GateCheck {
  const t = targetsFor(m.players);
  const m1v = m.m1_seatBias.firstOverLast.value;
  const m2v = m.m2_earlyLandLeader.winRate.value;
  const m3v = m.m3_firstMonopoly.winRate.value;
  const m4v = m.m4_reclaimsPerGame;
  const comeback = m.m5_comeback.rate.value;
  const r = {
    m1: m1v <= t.m1,
    m2: m2v <= t.m2,
    m3: m3v <= t.m3,
    m4: m4v <= t.m4,
    m5: comeback >= t.m5Comeback,
  };
  const over = (v: number, lim: number) => Math.max(0, v / lim - 1);
  const distance =
    over(m1v, t.m1) +
    over(m2v, t.m2) +
    over(m3v, t.m3) +
    over(m4v, t.m4) +
    Math.max(0, 1 - comeback / t.m5Comeback);
  return { ...r, passed: Object.values(r).filter(Boolean).length, distance: round4(distance) };
}

// ---------------------------------------------------------------------------------
// Thống kê
// ---------------------------------------------------------------------------------

/** Khoảng tin cậy Wilson 95% cho tỷ lệ k/n. */
export function wilson(k: number, n: number): Interval {
  if (n === 0) return { value: 0, lo: 0, hi: 0 };
  const z = 1.96;
  const p = k / n;
  const d = 1 + (z * z) / n;
  const c = p + (z * z) / (2 * n);
  const r = z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n));
  return { value: round4(p), lo: round4((c - r) / d), hi: round4((c + r) / d) };
}

/** Tỷ số hai tỷ lệ cùng mẫu (a/n ÷ b/n), khoảng tin cậy 95% theo log (delta method). */
export function ratioCI(a: number, b: number, n: number): Interval {
  if (a === 0 || b === 0) return { value: b === 0 ? Infinity : 0, lo: 0, hi: Infinity };
  const r = a / b;
  const se = Math.sqrt((1 - a / n) / a + (1 - b / n) / b);
  return {
    value: round4(r),
    lo: round4(r * Math.exp(-1.96 * se)),
    hi: round4(r * Math.exp(1.96 * se)),
  };
}

export function mean(xs: readonly number[]): number {
  return xs.length ? sum(xs) / xs.length : 0;
}
function sum(xs: readonly number[]): number {
  return xs.reduce((a, b) => a + b, 0);
}
function median(sorted: readonly number[]): number {
  const m = sorted.length >> 1;
  return sorted.length % 2 ? sorted[m]! : (sorted[m - 1]! + sorted[m]!) / 2;
}
function round4(x: number): number {
  return Math.round(x * 10000) / 10000;
}
