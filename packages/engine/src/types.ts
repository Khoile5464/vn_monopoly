// Kiểu dữ liệu công khai của engine. Tên trường khớp tài liệu thiết kế (phần Mô hình dữ liệu).

export type PlayerId = string;

// ---------- Dữ liệu tĩnh (đọc từ rules-data) ----------

/** Bộ tham số luật. Tên khoá giữ snake_case để khớp tài liệu thiết kế và file JSON. */
export interface RulesConfig {
  readonly rules_version: string;
  readonly players_min: number;
  readonly players_max: number;
  readonly starting_cash: number;
  /** R-01 (RC-1). Người ở ghế thứ i (0 = đi đầu) nhận thêm i × seat_bonus tiền khởi đầu. 0 = tắt. */
  readonly seat_bonus: number;
  readonly pass_go_bonus: number;
  readonly auction_on_decline: boolean;
  readonly auction_min_bid_ratio: number;
  readonly bid_timeout_sec: number;
  readonly buyout_base: number;
  readonly buyout_step: number;
  readonly hotel_blocks_buyout: boolean;
  /** R-07. true (v0.2) = giá nhà nhân cùng hệ số với giá đất; false (v0.1) = nhà tính ×1 giá xây. */
  readonly buyout_houses_scaled: boolean;
  readonly house_sell_ratio: number;
  readonly jail_fine: number;
  readonly mortgage_ratio: number;
  readonly max_rounds: number;
  /** R-10. monopoly = đủ bộ màu mới xây, xây đều (Monopoly). on_landing = dừng ở ô của mình thì được xây 1 nhà (v0.2). */
  readonly build_mode: 'monopoly' | 'on_landing';
  /** R-15. Mỗi người qua (hoặc dừng ở) ô Xuất phát đủ N lần thì nộp thuế đất một lần (0 = tắt). */
  readonly land_tax_go_passes: number;
  /** R-15. Tỷ lệ thuế trên tổng giá gốc đất + giá xây nhà đang sở hữu. */
  readonly land_tax_rate: number;
  /** R-11 (v0.2): ô Thuế tài sản thu tỷ lệ này × (giá gốc đất + giá xây nhà). 0 = nộp số cố định in trên ô. */
  readonly asset_tax_rate: number;
  /** R-11 (v0.2): ô Thuế thu nhập thu tỷ lệ này × tiền đã nhận kể từ lần qua Xuất phát gần nhất. 0 = số cố định. */
  readonly income_tax_rate: number;
  /** R-11. Cơ sở thuế thu nhập: 'income' = tiền nhận từ lần qua Xuất phát gần nhất; 'cash' = tiền mặt đang có. */
  readonly income_tax_base: 'income' | 'cash';
  /** R-06. true = đủ bộ màu thì mọi ô trong bộ thu thuê ×2, kể cả ô có nhà; false = chỉ ô chưa xây (Monopoly). */
  readonly monopoly_rent_all: boolean;
  readonly board_file: string;
  readonly cards_file: string;
}

export type TileKind =
  | 'go'
  | 'property'
  | 'station'
  | 'utility'
  | 'chance'
  | 'community'
  | 'tax'
  | 'jail'
  | 'free_parking'
  | 'go_to_jail';

export interface TileDef {
  readonly kind: TileKind;
  readonly id: string;
  readonly name: string;
  /** Nhóm màu (chỉ ô đất). */
  readonly group?: string;
  /** Giá gốc (đất, bến xe, công ty). */
  readonly price?: number;
  /** Đất: thuê theo số nhà 0..5. Bến xe: theo số bến 1..4. Công ty: hệ số xúc xắc theo số công ty 1..2. */
  readonly rent?: readonly number[];
  readonly houseCost?: number;
  /** Ô thuế: số tiền nộp (khi luật dùng số cố định). */
  readonly amount?: number;
  /** Ô thuế: loại thuế, để luật tính theo phần trăm. */
  readonly taxType?: 'income' | 'asset';
}

export interface BoardDef {
  readonly version: string;
  readonly tiles: readonly TileDef[];
}

export type CardEffect =
  | { readonly type: 'advance_to'; readonly tile: number }
  | {
      readonly type: 'advance_to_nearest';
      readonly kind: 'station' | 'utility';
      readonly rentMultiplier?: number;
      readonly utilityDiceMultiplier?: number;
    }
  | { readonly type: 'move_by'; readonly steps: number }
  | { readonly type: 'collect'; readonly amount: number }
  | { readonly type: 'pay'; readonly amount: number }
  | { readonly type: 'pay_each_player'; readonly amount: number }
  | { readonly type: 'collect_from_each_player'; readonly amount: number }
  | { readonly type: 'repairs'; readonly perHouse: number; readonly perHotel: number }
  | { readonly type: 'go_to_jail' }
  | { readonly type: 'jail_free' }
  // ---- E9-8 đợt 1 ----
  /** Người tài sản ròng thấp nhất (còn sống) nhận tiền từ ngân hàng. */
  | { readonly type: 'grant_poorest'; readonly amount: number }
  /** Người tài sản ròng cao nhất nộp `rate` × tiền mặt, chia đều cho những người còn lại. */
  | { readonly type: 'tax_richest'; readonly rate: number }
  /** Ô đất trống rẻ nhất trên bàn được đem ra đấu giá úp ngay. */
  | { readonly type: 'auction_cheapest' }
  /** Đi tới ô đất trống gần nhất phía trước, được mua giảm `discount`. */
  | { readonly type: 'advance_to_nearest_unowned'; readonly discount: number }
  /** Mọi người nộp `rate` × tiền mặt cho ngân hàng. */
  | { readonly type: 'pay_percent_all'; readonly rate: number }
  /** Mọi người nhận tiền từ ngân hàng. */
  | { readonly type: 'collect_all'; readonly amount: number }
  /** Gieo 2 xúc xắc: ra đôi thì nhận `amount`. */
  | { readonly type: 'lottery'; readonly amount: number };

export type DeckName = 'chance' | 'community';

export interface CardDef {
  readonly id: string;
  readonly deck: DeckName;
  readonly text: string;
  readonly effect: CardEffect;
}

export interface CardsDef {
  readonly version: string;
  readonly cards: readonly CardDef[];
}

export interface SeatSetup {
  readonly id: PlayerId;
  readonly name: string;
  readonly isBot: boolean;
}

// ---------- Trạng thái ván ----------

export type Phase =
  | 'AWAIT_ROLL'
  | 'AWAIT_BUY_DECISION'
  | 'AUCTION_BIDDING'
  | 'AWAIT_BUYOUT_DECISION'
  | 'DEBT_RESOLUTION'
  | 'BUILD_PHASE'
  | 'GAME_OVER';

export interface Player {
  id: PlayerId;
  /** Vị trí trong thứ tự đi (0 = đi đầu), bốc thăm lúc tạo ván. */
  seat: number;
  name: string;
  isBot: boolean;
  cash: number;
  position: number;
  inJail: boolean;
  jailTurns: number;
  /** id thẻ "Ra tù miễn phí" đang giữ. */
  jailCards: string[];
  alive: boolean;
  /** Số lần đã qua (hoặc dừng ở) ô Xuất phát — R-15. */
  goPasses: number;
  /** Tổng tiền đã nhận kể từ lần qua Xuất phát gần nhất (gồm cả thưởng qua Xuất phát) — thuế thu nhập. */
  incomeSinceGo: number;
}

export interface TileState {
  index: number;
  /** null = ngân hàng. */
  ownerId: PlayerId | null;
  /** 0–4 nhà, 5 = khách sạn. */
  houses: number;
  /** k: số lần đã bị mua lại. Về 0 khi ô về ngân hàng. */
  buyoutCount: number;
  /** Chủ ngay trước chủ hiện tại (null nếu mua từ ngân hàng). */
  prevOwnerId: PlayerId | null;
}

export interface DeckState {
  draw: string[];
  discard: string[];
}

export type AuctionKind = 'unowned' | 'distress';

export interface Auction {
  kind: AuctionKind;
  tileIndex: number;
  eligible: PlayerId[];
  /** Giá hợp lệ nhỏ nhất (khác 0). Đấu giá thường: auction_min_bid_ratio × giá gốc; bán tháo: giá sàn. */
  minBid: number;
  bids: Record<PlayerId, number>;
  /** 0 = lượt đầu, 1 = đấu lại do hoà. */
  round: 0 | 1;
  /** Giá lượt trước của người được đấu lại (giá mới không thấp hơn). */
  prevBids: Record<PlayerId, number>;
  /** Người nợ (chỉ khi bán tháo). */
  debtorId: PlayerId | null;
  /** Hạn nộp (ms epoch) — chỉ server online đặt; engine không đọc đồng hồ. */
  deadline: number | null;
}

export type Resume =
  | { readonly type: 'after_landing' }
  | { readonly type: 'after_rent'; readonly tileIndex: number }
  | { readonly type: 'leave_jail_move'; readonly steps: number }
  | { readonly type: 'charges'; readonly queue: readonly Charge[]; readonly then: Resume }
  /** Xử lý ô dừng chân (sau khi nộp thuế đất lúc qua Xuất phát). */
  | {
      readonly type: 'land';
      readonly rentMultiplier?: number;
      readonly utilityDiceMultiplier?: number;
      readonly buyDiscount?: number;
    };

export interface Charge {
  readonly payerId: PlayerId;
  readonly creditorId: PlayerId | null;
  readonly amount: number;
  readonly reason: DebtReason;
  /** Ô gây ra khoản nợ (tiền thuê). */
  readonly tileIndex?: number;
}

export type DebtReason = 'rent' | 'tax' | 'card' | 'jail_fine' | 'card_player' | 'land_tax';

export interface Debt {
  debtorId: PlayerId;
  creditorId: PlayerId | null;
  amount: number;
  reason: DebtReason;
  tileIndex?: number;
  resume: Resume;
}

export interface TurnState {
  doublesInRow: number;
  /** Được thêm lượt do gieo đôi. */
  extraTurn: boolean;
  lastDice: readonly [number, number] | null;
  /** build_mode = on_landing: ô được phép xây 1 nhà ở lượt này (ô vừa dừng chân). */
  buildTile: number | null;
  /** R-15: vừa qua Xuất phát đủ N lần, phải nộp thuế đất trước khi xử lý ô dừng chân. */
  landTaxDue: boolean;
}

export interface GameState {
  readonly rulesVersion: string;
  readonly config: RulesConfig;
  readonly board: BoardDef;
  readonly cards: CardsDef;
  readonly seed: string;
  rng: [number, number, number, number];
  /** Vòng hiện tại, bắt đầu từ 1. */
  round: number;
  /** Chỉ số trong players[] (= seat) của người đang đi. */
  activeSeat: number;
  phase: Phase;
  /** Sắp theo thứ tự đi. */
  players: Player[];
  tiles: TileState[];
  decks: Record<DeckName, DeckState>;
  turn: TurnState;
  /** Ô trống đang chờ quyết định mua, kèm giá mua (giá gốc, hoặc giá giảm từ thẻ E9-8). */
  pendingBuy: { tileIndex: number; price: number } | null;
  pendingBuyout: { tileIndex: number; price: number } | null;
  auction: Auction | null;
  debt: Debt | null;
  winner: PlayerId | null;
  /** Số action đã xử lý (dùng để gắn vào báo lỗi / xem lại). */
  actionCount: number;
  /** Chỉ dùng cho test: xúc xắc định sẵn, lấy trước RNG. */
  riggedDice: number[];
  /** Nhóm màu đã từng có độc quyền (để phát MONOPOLY_FORMED một lần mỗi nhóm/chủ). */
  monopolies: Record<string, PlayerId | null>;
}

// ---------- Action ----------

export type Action =
  | { type: 'ROLL'; playerId: PlayerId }
  | { type: 'PAY_JAIL'; playerId: PlayerId }
  | { type: 'USE_JAIL_CARD'; playerId: PlayerId }
  | { type: 'BUY'; playerId: PlayerId }
  | { type: 'DECLINE'; playerId: PlayerId }
  | { type: 'SUBMIT_BID'; playerId: PlayerId; amount: number }
  | { type: 'BUYOUT'; playerId: PlayerId }
  | { type: 'SKIP_BUYOUT'; playerId: PlayerId }
  | { type: 'SELL_HOUSE'; playerId: PlayerId; tileIndex: number }
  | { type: 'CHOOSE_DISTRESS_TILE'; playerId: PlayerId; tileIndex: number }
  | { type: 'BUILD'; playerId: PlayerId; tileIndex: number }
  | { type: 'END_TURN'; playerId: PlayerId };

export type ActionType = Action['type'];

/**
 * Action hợp lệ. SUBMIT_BID: giá hợp lệ là 0 (nếu allowPass) hoặc số nguyên trong [min, max].
 * Nếu min > max thì chỉ được bỏ qua (0).
 */
export type LegalAction =
  | Exclude<Action, { type: 'SUBMIT_BID' }>
  | { type: 'SUBMIT_BID'; playerId: PlayerId; min: number; max: number; allowPass: boolean };

export type ErrorCode =
  | 'GAME_OVER'
  | 'UNKNOWN_PLAYER'
  | 'NOT_YOUR_TURN'
  | 'WRONG_PHASE'
  | 'INSUFFICIENT_CASH'
  | 'INVALID_BID'
  | 'ALREADY_BID'
  | 'INVALID_TILE'
  | 'NOT_ALLOWED';

export interface EngineError {
  readonly code: ErrorCode;
  readonly message: string;
}

// ---------- Event ----------

export interface PlayerSnapshot {
  readonly id: PlayerId;
  readonly seat: number;
  readonly alive: boolean;
  readonly cash: number;
  readonly tiles: number;
  readonly netWorth: number;
}

export type EventBody =
  | { type: 'GAME_STARTED'; payload: { order: PlayerId[]; rulesVersion: string; seed: string } }
  | {
      type: 'DICE_ROLLED';
      payload: {
        playerId: PlayerId;
        dice: [number, number];
        purpose: 'move' | 'jail' | 'utility_card' | 'lottery';
      };
    }
  | { type: 'MOVED'; payload: { playerId: PlayerId; from: number; to: number; passedGo: boolean } }
  | { type: 'PASSED_GO'; payload: { playerId: PlayerId; amount: number; count: number } }
  | { type: 'BOUGHT'; payload: { playerId: PlayerId; tileIndex: number; price: number } }
  | { type: 'DECLINED'; payload: { playerId: PlayerId; tileIndex: number } }
  | {
      type: 'AUCTION_STARTED';
      payload: {
        kind: AuctionKind;
        tileIndex: number;
        eligible: PlayerId[];
        minBid: number;
        round: 0 | 1;
      };
    }
  | { type: 'BID_SUBMITTED'; payload: { playerId: PlayerId } }
  | {
      type: 'AUCTION_REVEALED';
      payload: {
        kind: AuctionKind;
        tileIndex: number;
        bids: Record<PlayerId, number>;
        round: 0 | 1;
      };
    }
  | {
      type: 'AUCTION_WON';
      payload: {
        kind: AuctionKind;
        tileIndex: number;
        winnerId: PlayerId;
        price: number;
        tieBreak: boolean;
      };
    }
  | { type: 'AUCTION_NO_SALE'; payload: { tileIndex: number } }
  | { type: 'BANK_BOUGHT'; payload: { tileIndex: number; price: number; sellerId: PlayerId } }
  | {
      type: 'RENT_PAID';
      payload: { payerId: PlayerId; ownerId: PlayerId; tileIndex: number; amount: number };
    }
  | {
      type: 'BUYOUT';
      payload: {
        buyerId: PlayerId;
        sellerId: PlayerId;
        tileIndex: number;
        price: number;
        k: number;
        reclaim: boolean;
      };
    }
  | {
      type: 'PAID';
      payload: {
        payerId: PlayerId;
        creditorId: PlayerId | null;
        amount: number;
        reason: DebtReason;
      };
    }
  | { type: 'COLLECTED'; payload: { playerId: PlayerId; amount: number; source: 'card' } }
  | { type: 'CARD_DRAWN'; payload: { playerId: PlayerId; deck: DeckName; cardId: string } }
  | { type: 'WENT_TO_JAIL'; payload: { playerId: PlayerId; cause: 'tile' | 'card' | 'doubles' } }
  | {
      type: 'LEFT_JAIL';
      payload: { playerId: PlayerId; method: 'fine' | 'card' | 'doubles' | 'forced_fine' };
    }
  | {
      type: 'HOUSE_BUILT';
      payload: { playerId: PlayerId; tileIndex: number; houses: number; cost: number };
    }
  | {
      type: 'HOUSE_SOLD';
      payload: { playerId: PlayerId; tileIndex: number; houses: number; refund: number };
    }
  | { type: 'MONOPOLY_FORMED'; payload: { playerId: PlayerId; group: string } }
  | {
      type: 'DEBT_STARTED';
      payload: {
        debtorId: PlayerId;
        creditorId: PlayerId | null;
        amount: number;
        reason: DebtReason;
      };
    }
  | {
      type: 'DEBT_PAID';
      payload: { debtorId: PlayerId; creditorId: PlayerId | null; amount: number };
    }
  | {
      type: 'BANKRUPT';
      payload: { playerId: PlayerId; creditorId: PlayerId | null; cashTransferred: number };
    }
  | { type: 'TURN_ENDED'; payload: { playerId: PlayerId } }
  | { type: 'ROUND_ENDED'; payload: { round: number; players: PlayerSnapshot[] } }
  | {
      type: 'GAME_OVER';
      payload: {
        winnerId: PlayerId;
        reason: 'last_standing' | 'max_rounds';
        ranking: PlayerSnapshot[];
      };
    };

export type GameEvent = EventBody & { readonly round: number; readonly seat: number };
export type EventType = GameEvent['type'];

export type StepResult =
  | { readonly ok: true; readonly state: GameState; readonly events: GameEvent[] }
  | { readonly ok: false; readonly error: EngineError };

// ---------- View ----------

export interface AuctionView extends Omit<Auction, 'bids' | 'prevBids'> {
  /** Chỉ chứa giá của chính người xem (nếu đã nộp). */
  bids: Record<PlayerId, number>;
  submitted: PlayerId[];
  prevBids: Record<PlayerId, number>;
}

export type PlayerView = Readonly<
  Omit<GameState, 'rng' | 'auction' | 'riggedDice' | 'seed'> & {
    viewerId: PlayerId | 'spectator';
    auction: AuctionView | null;
  }
>;
