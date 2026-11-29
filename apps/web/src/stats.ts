// Thống kê từng người trong ván (E4-2), cộng dồn từ event của engine. Chỉ để hiển thị.
import type { GameEvent, PlayerId } from '@diato/engine';

export interface PlayerStats {
  rentPaid: number;
  rentReceived: number;
  /** Số lần ép mua lại ô của người khác, và tổng tiền đã chi. */
  buyouts: number;
  buyoutSpent: number;
  /** Số lần bị ép bán, và tổng tiền đã nhận. */
  boughtOut: number;
  buyoutEarned: number;
  auctionsWon: number;
  /** Vòng phá sản (nếu có). */
  bankruptRound: number | null;
}

export type Stats = Record<PlayerId, PlayerStats>;

const empty = (): PlayerStats => ({
  rentPaid: 0,
  rentReceived: 0,
  buyouts: 0,
  buyoutSpent: 0,
  boughtOut: 0,
  buyoutEarned: 0,
  auctionsWon: 0,
  bankruptRound: null,
});

export function addEvents(stats: Stats, events: readonly GameEvent[]): Stats {
  const out: Stats = { ...stats };
  const get = (id: PlayerId) => (out[id] = { ...(out[id] ?? empty()) });
  for (const e of events) {
    switch (e.type) {
      case 'RENT_PAID':
        get(e.payload.payerId).rentPaid += e.payload.amount;
        get(e.payload.ownerId).rentReceived += e.payload.amount;
        break;
      case 'BUYOUT': {
        const b = get(e.payload.buyerId);
        b.buyouts += 1;
        b.buyoutSpent += e.payload.price;
        const s = get(e.payload.sellerId);
        s.boughtOut += 1;
        s.buyoutEarned += e.payload.price;
        break;
      }
      case 'AUCTION_WON':
        get(e.payload.winnerId).auctionsWon += 1;
        break;
      case 'BANKRUPT':
        get(e.payload.playerId).bankruptRound = e.round;
        break;
      default:
        break;
    }
  }
  return out;
}

export function statsOf(stats: Stats, id: PlayerId): PlayerStats {
  return stats[id] ?? empty();
}
