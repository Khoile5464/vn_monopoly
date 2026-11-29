// Chữ hiển thị. Chỉ định dạng, không tính luật.
import type { GameEvent, GameState, Phase, PlayerId, PlayerView } from '@diato/engine';

type Readable = GameState | PlayerView;

export const money = (n: number) => n.toLocaleString('vi-VN');

export const PLAYER_COLORS = ['#d94841', '#2f6fdb', '#2f9e44', '#e8a317', '#8e44ad', '#16a2b8'];

export const GROUP_COLORS: Record<string, string> = {
  brown: '#8b5a2b',
  light_blue: '#8ecdf0',
  pink: '#d6338a',
  orange: '#f08c00',
  red: '#e03131',
  yellow: '#f5d90a',
  green: '#2b8a3e',
  dark_blue: '#1c3f94',
};

export const PHASE_LABEL: Record<Phase, string> = {
  AWAIT_ROLL: 'Chờ gieo xúc xắc',
  AWAIT_BUY_DECISION: 'Quyết định mua đất',
  AUCTION_BIDDING: 'Đấu giá úp',
  AWAIT_BUYOUT_DECISION: 'Quyết định mua lại',
  DEBT_RESOLUTION: 'Xử lý vỡ nợ',
  BUILD_PHASE: 'Giai đoạn xây dựng',
  GAME_OVER: 'Kết thúc ván',
};

export function playerName(s: Readable, id: PlayerId | null): string {
  if (id === null) return 'Ngân hàng';
  return s.players.find((p) => p.id === id)?.name ?? id;
}

export function playerColor(s: Readable, id: PlayerId | null): string {
  if (id === null) return '#999';
  const i = s.players.findIndex((p) => p.id === id);
  return PLAYER_COLORS[Number(id.slice(1)) - 1] ?? PLAYER_COLORS[i] ?? '#999';
}

export function tileName(s: Readable, i: number): string {
  return s.board.tiles[i]?.name ?? `Ô ${i}`;
}

const REASON: Record<string, string> = {
  rent: 'tiền thuê',
  tax: 'thuế',
  card: 'thẻ',
  jail_fine: 'phạt ra tù',
  card_player: 'thẻ',
  land_tax: 'thuế đất',
};

export function describeEvent(s: GameState, e: GameEvent): string | null {
  const n = (id: PlayerId | null) => playerName(s, id);
  const t = (i: number) => tileName(s, i);
  switch (e.type) {
    case 'GAME_STARTED':
      return `Bắt đầu ván (luật ${e.payload.rulesVersion}). Thứ tự đi: ${e.payload.order.map(n).join(' → ')}`;
    case 'DICE_ROLLED':
      return `${n(e.payload.playerId)} ${e.payload.purpose === 'lottery' ? 'dò vé số:' : 'gieo'} ${e.payload.dice[0]} + ${e.payload.dice[1]}${e.payload.dice[0] === e.payload.dice[1] ? ' (đôi)' : ''}`;
    case 'MOVED':
      return null;
    case 'PASSED_GO':
      return `${n(e.payload.playerId)} qua Xuất phát (lần ${e.payload.count}), nhận ${money(e.payload.amount)}`;
    case 'BOUGHT':
      return `${n(e.payload.playerId)} mua ${t(e.payload.tileIndex)} giá ${money(e.payload.price)}`;
    case 'DECLINED':
      return `${n(e.payload.playerId)} từ chối mua ${t(e.payload.tileIndex)}`;
    case 'AUCTION_STARTED':
      return e.payload.round === 0
        ? `Đấu giá úp ${e.payload.kind === 'distress' ? 'bán tháo ' : ''}${t(e.payload.tileIndex)}: giá tối thiểu ${money(e.payload.minBid)}`
        : `Hoà giá — ${e.payload.eligible.map(n).join(', ')} ra giá kín lại`;
    case 'BID_SUBMITTED':
      return null;
    case 'AUCTION_REVEALED':
      return `Lật giá: ${Object.entries(e.payload.bids)
        .map(([id, b]) => `${n(id)} ${b ? money(b) : 'bỏ qua'}`)
        .join(' · ')}`;
    case 'AUCTION_WON':
      return `${n(e.payload.winnerId)} thắng đấu giá ${t(e.payload.tileIndex)} với ${money(e.payload.price)}${e.payload.tieBreak ? ' (phân xử hoà theo thứ tự đi)' : ''}`;
    case 'AUCTION_NO_SALE':
      return `Không ai mua ${t(e.payload.tileIndex)}, ô vẫn trống`;
    case 'BANK_BOUGHT':
      return `Không ai đạt giá sàn — ngân hàng mua ${t(e.payload.tileIndex)} của ${n(e.payload.sellerId)} với ${money(e.payload.price)}`;
    case 'RENT_PAID':
      return `${n(e.payload.payerId)} trả ${money(e.payload.amount)} tiền thuê ${t(e.payload.tileIndex)} cho ${n(e.payload.ownerId)}`;
    case 'BUYOUT':
      return `${n(e.payload.buyerId)} MUA LẠI ${t(e.payload.tileIndex)} của ${n(e.payload.sellerId)} với ${money(e.payload.price)}${e.payload.reclaim ? ' (giành lại)' : ''}`;
    case 'PAID':
      return `${n(e.payload.payerId)} trả ${money(e.payload.amount)} ${REASON[e.payload.reason] ?? ''} cho ${n(e.payload.creditorId)}`;
    case 'COLLECTED':
      return `${n(e.payload.playerId)} nhận ${money(e.payload.amount)}`;
    case 'CARD_DRAWN': {
      const c = s.cards.cards.find((x) => x.id === e.payload.cardId);
      return `${n(e.payload.playerId)} rút ${e.payload.deck === 'chance' ? 'Cơ hội' : 'Khí vận'}: “${c?.text ?? e.payload.cardId}”`;
    }
    case 'WENT_TO_JAIL':
      return `${n(e.payload.playerId)} vào tù`;
    case 'LEFT_JAIL':
      return `${n(e.payload.playerId)} ra tù`;
    case 'HOUSE_BUILT':
      return `${n(e.payload.playerId)} xây ${e.payload.houses === 5 ? 'khách sạn' : `nhà thứ ${e.payload.houses}`} ở ${t(e.payload.tileIndex)} (${money(e.payload.cost)})`;
    case 'HOUSE_SOLD':
      return `${n(e.payload.playerId)} bán nhà ở ${t(e.payload.tileIndex)}, nhận ${money(e.payload.refund)}`;
    case 'MONOPOLY_FORMED':
      return `${n(e.payload.playerId)} có đủ bộ màu ${e.payload.group}`;
    case 'DEBT_STARTED':
      return `${n(e.payload.debtorId)} VỠ NỢ: cần trả ${money(e.payload.amount)} ${REASON[e.payload.reason] ?? ''}`;
    case 'DEBT_PAID':
      return `${n(e.payload.debtorId)} đã trả xong nợ`;
    case 'BANKRUPT':
      return `${n(e.payload.playerId)} PHÁ SẢN`;
    case 'TURN_ENDED':
      return null;
    case 'ROUND_ENDED':
      return `— Hết vòng ${e.payload.round} —`;
    case 'GAME_OVER':
      return `Kết thúc ván: ${n(e.payload.winnerId)} thắng (${e.payload.reason === 'max_rounds' ? 'hết số vòng, xếp theo tài sản ròng' : 'người cuối cùng còn trong ván'})`;
  }
}
