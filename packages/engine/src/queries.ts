// Hàm đọc thuần trên GameState / PlayerView: tiền thuê, giá mua lại, độc quyền, tài sản ròng.
// Dùng chung cho engine, bot và giao diện — để không nơi nào tự tính lại luật.
import type {
  BoardDef,
  GameState,
  PlayerId,
  PlayerSnapshot,
  PlayerView,
  TileDef,
  TileState,
} from './types';

type ReadState = Pick<GameState, 'board' | 'tiles' | 'players' | 'config'> | PlayerView;

const groupCache = new WeakMap<BoardDef, Map<string, number[]>>();
const kindCache = new WeakMap<BoardDef, Map<string, number[]>>();

export function groupTiles(board: BoardDef, group: string): readonly number[] {
  let m = groupCache.get(board);
  if (!m) {
    m = new Map();
    board.tiles.forEach((t, i) => {
      if (t.kind === 'property' && t.group) {
        const arr = m!.get(t.group) ?? [];
        arr.push(i);
        m!.set(t.group, arr);
      }
    });
    groupCache.set(board, m);
  }
  return m.get(group) ?? [];
}

export function allGroups(board: BoardDef): string[] {
  groupTiles(board, '');
  return [...(groupCache.get(board)?.keys() ?? [])];
}

export function tilesOfKind(board: BoardDef, kind: 'station' | 'utility'): readonly number[] {
  let m = kindCache.get(board);
  if (!m) {
    m = new Map();
    board.tiles.forEach((t, i) => {
      const arr = m!.get(t.kind) ?? [];
      arr.push(i);
      m!.set(t.kind, arr);
    });
    kindCache.set(board, m);
  }
  return m.get(kind) ?? [];
}

export function tileDef(s: ReadState, index: number): TileDef {
  const t = s.board.tiles[index];
  if (!t) throw new Error(`tile ${index} không tồn tại`);
  return t;
}

export function tileState(s: ReadState, index: number): TileState {
  const t = s.tiles[index];
  if (!t) throw new Error(`tile ${index} không tồn tại`);
  return t;
}

export function isOwnable(def: TileDef): boolean {
  return def.kind === 'property' || def.kind === 'station' || def.kind === 'utility';
}

export function basePrice(def: TileDef): number {
  return def.price ?? 0;
}

/** Người chơi sở hữu đủ mọi ô của nhóm màu. */
export function ownsGroup(s: ReadState, playerId: PlayerId, group: string): boolean {
  const idx = groupTiles(s.board, group);
  return idx.length > 0 && idx.every((i) => s.tiles[i]?.ownerId === playerId);
}

/** Tổng giá xây của nhà trên ô (khách sạn = 5 lần xây). */
export function buildingValue(def: TileDef, houses: number): number {
  return houses * (def.houseCost ?? 0);
}

/** R-07: giá gốc × buyout_base × (1 + buyout_step × k) + giá xây nhà (×1). Làm tròn xuống. */
export function buyoutPrice(s: ReadState, index: number): number {
  const def = tileDef(s, index);
  const t = tileState(s, index);
  const mult = s.config.buyout_base * (1 + s.config.buyout_step * t.buyoutCount);
  const houses = buildingValue(def, t.houses);
  // v0.2: phần nhà nhân cùng hệ số với phần đất. v0.1: nhà tính ×1 giá xây.
  if (s.config.buyout_houses_scaled) return Math.floor((basePrice(def) + houses) * mult + 1e-9);
  return Math.floor(basePrice(def) * mult + 1e-9) + houses;
}

/** R-12: giá sàn bán tháo = mortgage_ratio × giá gốc, làm tròn xuống. */
export function distressFloor(s: ReadState, index: number): number {
  return Math.floor(basePrice(tileDef(s, index)) * s.config.mortgage_ratio + 1e-9);
}

/** R-05: giá tối thiểu khi đấu giá đất trống (ít nhất 1, vì 0 nghĩa là bỏ qua). */
export function auctionMinBid(s: ReadState, index: number): number {
  return Math.max(
    1,
    Math.ceil(basePrice(tileDef(s, index)) * s.config.auction_min_bid_ratio - 1e-9),
  );
}

/** R-06: tiền thuê. `diceTotal` cho công ty; `multiplier` cho thẻ bến xe ×2; `utilityMultiplier` cho thẻ công ty ×10. */
export function rentFor(
  s: ReadState,
  index: number,
  diceTotal: number,
  opts: { multiplier?: number; utilityMultiplier?: number } = {},
): number {
  const def = tileDef(s, index);
  const t = tileState(s, index);
  const owner = t.ownerId;
  if (owner === null || !def.rent) return 0;
  let rent = 0;
  if (def.kind === 'property') {
    const fullSet = def.group !== undefined && ownsGroup(s, owner, def.group);
    // R-06: đủ bộ màu thì ×2. Monopoly gốc chỉ nhân ô chưa xây; monopoly_rent_all nhân cả ô có nhà.
    const double = fullSet && (t.houses === 0 || s.config.monopoly_rent_all);
    rent = (def.rent[t.houses] ?? 0) * (double ? 2 : 1);
  } else if (def.kind === 'station') {
    const n = tilesOfKind(s.board, 'station').filter((i) => s.tiles[i]?.ownerId === owner).length;
    rent = def.rent[n - 1] ?? 0;
  } else if (def.kind === 'utility') {
    const n = tilesOfKind(s.board, 'utility').filter((i) => s.tiles[i]?.ownerId === owner).length;
    const mult = opts.utilityMultiplier ?? def.rent[n - 1] ?? 0;
    rent = mult * diceTotal;
  }
  return rent * (opts.multiplier ?? 1);
}

export function netWorth(s: ReadState, playerId: PlayerId): number {
  const p = s.players.find((x) => x.id === playerId);
  if (!p || !p.alive) return 0;
  let w = p.cash;
  s.tiles.forEach((t, i) => {
    if (t.ownerId === playerId) {
      const def = s.board.tiles[i]!;
      w += basePrice(def) + buildingValue(def, t.houses);
    }
  });
  return w;
}

export function snapshot(s: ReadState): PlayerSnapshot[] {
  return s.players.map((p) => ({
    id: p.id,
    seat: p.seat,
    alive: p.alive,
    cash: p.cash,
    tiles: s.tiles.reduce((n, t) => n + (t.ownerId === p.id ? 1 : 0), 0),
    netWorth: netWorth(s, p.id),
  }));
}

/** R-10: được xây thêm một nhà trên ô này không (bỏ qua điều kiện tiền). */
export function canBuildOn(s: ReadState, playerId: PlayerId, index: number): boolean {
  const def = tileDef(s, index);
  const t = tileState(s, index);
  if (def.kind !== 'property' || !def.group || t.ownerId !== playerId || t.houses >= 5)
    return false;
  // v0.2: không cần đủ bộ, không cần xây đều (core chỉ cho xây ở ô vừa dừng chân).
  if (s.config.build_mode === 'on_landing') return true;
  if (!ownsGroup(s, playerId, def.group)) return false;
  const min = Math.min(...groupTiles(s.board, def.group).map((i) => s.tiles[i]!.houses));
  return t.houses === min;
}

/** R-10: bán đều — chỉ bán ở ô có nhiều nhà nhất trong các ô cùng nhóm mình đang giữ. */
export function canSellHouseOn(s: ReadState, playerId: PlayerId, index: number): boolean {
  const def = tileDef(s, index);
  const t = tileState(s, index);
  if (def.kind !== 'property' || !def.group || t.ownerId !== playerId || t.houses <= 0)
    return false;
  if (s.config.build_mode === 'on_landing') return true;
  const mine = groupTiles(s.board, def.group).filter((i) => s.tiles[i]!.ownerId === playerId);
  const max = Math.max(...mine.map((i) => s.tiles[i]!.houses));
  return t.houses === max;
}

export function houseRefund(s: ReadState, index: number): number {
  return Math.floor((tileDef(s, index).houseCost ?? 0) * s.config.house_sell_ratio + 1e-9);
}

export function ownedTiles(s: ReadState, playerId: PlayerId): number[] {
  const out: number[] = [];
  s.tiles.forEach((t, i) => {
    if (t.ownerId === playerId) out.push(i);
  });
  return out;
}

/** R-15: thuế đất = land_tax_rate × (tổng giá gốc đất + giá xây nhà), làm tròn xuống. */
export function landTaxDue(s: ReadState, playerId: PlayerId): number {
  let base = 0;
  s.tiles.forEach((t, i) => {
    if (t.ownerId === playerId) {
      const def = s.board.tiles[i]!;
      base += basePrice(def) + buildingValue(def, t.houses);
    }
  });
  return Math.floor(base * s.config.land_tax_rate + 1e-9);
}

/** Giá trị bất động sản = tổng giá gốc đất + giá xây nhà đang sở hữu. */
export function propertyValue(s: ReadState, playerId: PlayerId): number {
  let v = 0;
  s.tiles.forEach((t, i) => {
    if (t.ownerId === playerId) {
      const def = s.board.tiles[i]!;
      v += basePrice(def) + buildingValue(def, t.houses);
    }
  });
  return v;
}

/** R-11: số tiền phải nộp khi dừng ở ô thuế `index`. */
export function taxTileDue(s: ReadState, playerId: PlayerId, index: number): number {
  const def = tileDef(s, index);
  if (def.taxType === 'asset' && s.config.asset_tax_rate > 0)
    return Math.floor(propertyValue(s, playerId) * s.config.asset_tax_rate + 1e-9);
  if (def.taxType === 'income' && s.config.income_tax_rate > 0) {
    const p = s.players.find((x) => x.id === playerId);
    const base = s.config.income_tax_base === 'cash' ? (p?.cash ?? 0) : (p?.incomeSinceGo ?? 0);
    return Math.floor(base * s.config.income_tax_rate + 1e-9);
  }
  return def.amount ?? 0;
}
