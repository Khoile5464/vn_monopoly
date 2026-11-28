// Bot dùng đúng giao diện người chơi: decide(view, legalActions) → action. Không bao giờ đọc GameState gốc.
import { Rng, basePrice, groupTiles, ownsGroup, tilesOfKind } from '@diato/engine';
import type { Action, LegalAction, PlayerId, PlayerView, TileDef } from '@diato/engine';

export interface Bot {
  readonly name: string;
  decide(view: PlayerView, legal: readonly LegalAction[]): Action;
}

// ---------------------------------------------------------------------------------
// random: chọn ngẫu nhiên trong action hợp lệ (dùng cho test bất biến)
// ---------------------------------------------------------------------------------

export function randomBot(seed: string): Bot {
  const rng = new Rng(seed);
  return {
    name: 'random',
    decide(_view, legal) {
      const a = rng.pick(legal);
      if (a.type === 'SUBMIT_BID') {
        const { playerId, min, max, allowPass } = a;
        if (min > max) return { type: 'SUBMIT_BID', playerId, amount: 0 };
        if (allowPass && rng.float() < 0.4) return { type: 'SUBMIT_BID', playerId, amount: 0 };
        return {
          type: 'SUBMIT_BID',
          playerId,
          amount: min + rng.int(Math.min(max, min * 4) - min + 1),
        };
      }
      return a;
    },
  };
}

// ---------------------------------------------------------------------------------
// basic: heuristic có tham số. Các giá trị mặc định = "bot cơ bản" của chỉ số cân bằng.
// ---------------------------------------------------------------------------------

export interface BasicParams {
  /** Tiền mặt muốn giữ lại sau mỗi lần chi. */
  reserve: number;
  /** Định giá ô khi đấu giá = giá gốc × valueMult (× thêm groupBonus nếu ô giúp đủ bộ hoặc chặn đối thủ đủ bộ). */
  valueMult: number;
  groupBonus: number;
  /** Ghi giá kín = định giá × bidShade (đấu giá giá-thứ-nhất nên ghi thấp hơn giá trị thật). */
  bidShade: number;
  /** Cố ý từ chối mua để đấu giá rẻ hơn khi ô không giúp đủ bộ. */
  declineToAuction: boolean;
  /** never | strategic (đủ bộ / phá độc quyền / trả đũa) | any. */
  buyoutMode: 'never' | 'strategic' | 'any';
  /** Không mua lại nếu giá > maxBuyoutMultiple × giá gốc (phần đất). */
  maxBuyoutMultiple: number;
  /** Mua lại ô vừa bị lấy của mình (bot trả đũa — chỉ số 4). */
  retaliate: boolean;
  /** Số nhà tối đa muốn xây trên mỗi ô (5 = khách sạn). */
  maxHouses: number;
  /** Nộp phạt ra tù sớm nếu vòng hiện tại ≤ giá trị này. */
  payJailUntilRound: number;
  /** Độ dao động giá đấu: hệ số ghi giá ngẫu nhiên trong [bidShade − bidNoise, bidShade + bidNoise]. 0 = luôn đúng bidShade. */
  bidNoise: number;
}

export const DEFAULT_BASIC: BasicParams = {
  reserve: 150,
  valueMult: 1,
  groupBonus: 0.5,
  bidShade: 0.8,
  declineToAuction: false,
  buyoutMode: 'strategic',
  maxBuyoutMultiple: 3,
  retaliate: true,
  maxHouses: 5,
  payJailUntilRound: 15,
  bidNoise: 0,
};

export function basicBot(params: Partial<BasicParams> = {}, name = 'basic', seed = name): Bot {
  const P: BasicParams = { ...DEFAULT_BASIC, ...params };
  const rng = new Rng(`bot-${seed}`);
  return {
    name,
    decide(view, legal) {
      const me = view.viewerId as PlayerId;
      const cash = view.players.find((p) => p.id === me)!.cash;
      const has = (t: Action['type']) => legal.find((a) => a.type === t);
      const act = (
        type: Exclude<
          Action['type'],
          'SUBMIT_BID' | 'SELL_HOUSE' | 'BUILD' | 'CHOOSE_DISTRESS_TILE'
        >,
      ): Action => ({ type, playerId: me }) as Action;

      switch (view.phase) {
        case 'AWAIT_ROLL': {
          const p = view.players.find((x) => x.id === me)!;
          if (p.inJail && view.round <= P.payJailUntilRound) {
            if (has('USE_JAIL_CARD')) return act('USE_JAIL_CARD');
            if (has('PAY_JAIL') && cash - view.config.jail_fine >= P.reserve)
              return act('PAY_JAIL');
          }
          return act('ROLL');
        }
        case 'AWAIT_BUY_DECISION': {
          const idx = view.pendingBuy!.tileIndex;
          const price = basePrice(view.board.tiles[idx]!);
          const strategic = helpsMe(view, me, idx) || blocksOpponent(view, me, idx);
          if (has('BUY') && (strategic || !P.declineToAuction)) {
            if (cash - price >= P.reserve || (strategic && cash >= price)) return act('BUY');
          }
          return act('DECLINE');
        }
        case 'AUCTION_BIDDING': {
          const la = legal.find((a) => a.type === 'SUBMIT_BID');
          if (!la || la.type !== 'SUBMIT_BID') return legal[0] as Action;
          const a = view.auction!;
          const idx = a.tileIndex;
          let value = basePrice(view.board.tiles[idx]!) * P.valueMult;
          if (helpsMe(view, me, idx) || blocksOpponent(view, me, idx)) value *= 1 + P.groupBonus;
          const budget = cash - P.reserve;
          const shade = P.bidShade + (P.bidNoise > 0 ? (rng.float() * 2 - 1) * P.bidNoise : 0);
          let bid = Math.floor(Math.min(value * shade, budget));
          if (!la.allowPass) bid = Math.max(bid, la.min); // đấu lại do hoà: không được bỏ
          if (bid < la.min || bid > la.max) bid = la.allowPass ? 0 : la.min;
          return { type: 'SUBMIT_BID', playerId: me, amount: Math.min(bid, la.max) };
        }
        case 'AWAIT_BUYOUT_DECISION': {
          if (!has('BUYOUT') || P.buyoutMode === 'never') return act('SKIP_BUYOUT');
          const idx = view.pendingBuyout!.tileIndex;
          const price = view.pendingBuyout!.price;
          const def = view.board.tiles[idx]!;
          const t = view.tiles[idx]!;
          const landMultiple = (price - (def.houseCost ?? 0) * t.houses) / basePrice(def);
          const affordable = cash - price >= P.reserve;
          const revenge = P.retaliate && t.prevOwnerId === me;
          if (!affordable) return act('SKIP_BUYOUT');
          if (revenge) return act('BUYOUT');
          if (landMultiple > P.maxBuyoutMultiple) return act('SKIP_BUYOUT');
          if (P.buyoutMode === 'any') return act('BUYOUT');
          const owner = t.ownerId!;
          const breaksMonopoly = def.group !== undefined && ownsGroup(view, owner, def.group);
          if (helpsMe(view, me, idx) || breaksMonopoly) return act('BUYOUT');
          return act('SKIP_BUYOUT');
        }
        case 'DEBT_RESOLUTION': {
          // Ưu tiên bán tháo ô rẻ nhất không thuộc bộ đang độc quyền; nếu không có thì bán nhà.
          const distress = legal.filter((a) => a.type === 'CHOOSE_DISTRESS_TILE');
          const sell = legal.filter((a) => a.type === 'SELL_HOUSE');
          const notMonopoly = distress.filter((a) => {
            const g = view.board.tiles[(a as { tileIndex: number }).tileIndex]!.group;
            return !g || !ownsGroup(view, me, g);
          });
          const pool = notMonopoly.length ? notMonopoly : sell.length ? sell : distress;
          return cheapest(view, pool);
        }
        case 'BUILD_PHASE': {
          const builds = legal.filter(
            (a) =>
              a.type === 'BUILD' &&
              view.tiles[a.tileIndex]!.houses < P.maxHouses &&
              cash - (view.board.tiles[a.tileIndex]!.houseCost ?? 0) >= P.reserve,
          );
          if (builds.length) return cheapest(view, builds);
          return act('END_TURN');
        }
        default:
          return legal[0] as Action;
      }
    },
  };
}

function cheapest(view: PlayerView, actions: readonly LegalAction[]): Action {
  let best = actions[0]!;
  let bestPrice = Infinity;
  for (const a of actions) {
    if (!('tileIndex' in a)) continue;
    const price = basePrice(view.board.tiles[a.tileIndex]!);
    if (price < bestPrice) {
      best = a;
      bestPrice = price;
    }
  }
  return best as Action;
}

/** Ô này giúp mình đủ bộ (mình đã có mọi ô khác trong nhóm / đủ bến xe-công ty thì tăng giá trị). */
function helpsMe(view: PlayerView, me: PlayerId, idx: number): boolean {
  const def: TileDef = view.board.tiles[idx]!;
  if (def.kind === 'station' || def.kind === 'utility') {
    return tilesOfKind(view.board, def.kind).some(
      (i) => i !== idx && view.tiles[i]!.ownerId === me,
    );
  }
  if (!def.group) return false;
  return groupTiles(view.board, def.group).every((i) => i === idx || view.tiles[i]!.ownerId === me);
}

/** Một đối thủ đã có mọi ô khác trong nhóm. */
function blocksOpponent(view: PlayerView, me: PlayerId, idx: number): boolean {
  const def = view.board.tiles[idx]!;
  if (!def.group) return false;
  const others = groupTiles(view.board, def.group).filter((i) => i !== idx);
  const owner = view.tiles[others[0]!]?.ownerId ?? null;
  return owner !== null && owner !== me && others.every((i) => view.tiles[i]!.ownerId === owner);
}

/**
 * Bot dùng trong giao diện thử: ghi giá đấu khó đoán hơn (70%–130% giá trị ước tính, tuỳ lần),
 * để người chơi không thể chắc thắng bằng cách ghi hơn 80% một chút.
 * Mô phỏng cân bằng vẫn dùng DEFAULT_BASIC để số liệu so sánh được với các báo cáo trước.
 */
export const PLAYTEST_BOT: Partial<BasicParams> = { bidShade: 1, bidNoise: 0.3 };

/** Bộ chiến thuật dùng cho phép quét chỉ số 6 (khoảng cách kỹ năng). */
export function strategyGrid(): Array<{ name: string; params: Partial<BasicParams> }> {
  const out: Array<{ name: string; params: Partial<BasicParams> }> = [];
  for (const reserve of [50, 150, 300])
    for (const bidShade of [0.6, 0.8, 1.0])
      for (const buyoutMode of ['never', 'strategic', 'any'] as const)
        for (const declineToAuction of [false, true])
          out.push({
            name: `r${reserve}-s${bidShade}-${buyoutMode}${declineToAuction ? '-dec' : ''}`,
            params: { reserve, bidShade, buyoutMode, declineToAuction },
          });
  return out;
}

export { playGame, nextActor } from './play';
export type { PlayOptions, PlayResult } from './play';
