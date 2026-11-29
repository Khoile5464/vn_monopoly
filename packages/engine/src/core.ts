// Lõi engine: createGame, step, legalActions. Mọi luật R-01 → R-14 nằm ở đây (trừ R-08, R-09 đã bỏ).
// Bên trong dùng hàm biến đổi tại chỗ trên bản sao; API công khai `step` là hàm thuần (ADR-001).
import { BOARD_SIZE, JAIL_INDEX } from './data';
import {
  auctionMinBid,
  basePrice,
  buyoutPrice,
  canBuildOn,
  canSellHouseOn,
  distressFloor,
  houseRefund,
  isOwnable,
  netWorth,
  taxTileDue,
  landTaxDue,
  ownedTiles,
  ownsGroup,
  rentFor,
  snapshot,
  tilesOfKind,
} from './queries';
import { nextInt, seedFromString, shuffled } from './rng';
import type {
  Action,
  ActionType,
  Auction,
  AuctionKind,
  BoardDef,
  CardDef,
  CardsDef,
  Charge,
  DeckName,
  EngineError,
  ErrorCode,
  EventBody,
  GameEvent,
  GameState,
  LegalAction,
  Phase,
  Player,
  PlayerId,
  Resume,
  RulesConfig,
  SeatSetup,
  StepResult,
} from './types';

interface Ctx {
  readonly s: GameState;
  readonly ev: GameEvent[];
}

const AFTER_LANDING: Resume = { type: 'after_landing' };

// ====================================================================================
// Tạo ván (R-01)
// ====================================================================================

export function createGame(
  config: RulesConfig,
  board: BoardDef,
  cards: CardsDef,
  seats: readonly SeatSetup[],
  seed: string,
): { state: GameState; events: GameEvent[] } {
  if (seats.length < config.players_min || seats.length > config.players_max) {
    throw new Error(
      `Cần ${config.players_min}–${config.players_max} người chơi, có ${seats.length}`,
    );
  }
  if (new Set(seats.map((x) => x.id)).size !== seats.length)
    throw new Error('id người chơi bị trùng');
  const rng = seedFromString(seed);
  const order = shuffled(rng, seats);
  const players: Player[] = order.map((p, i) => ({
    id: p.id,
    seat: i,
    name: p.name,
    isBot: p.isBot,
    cash: config.starting_cash + i * config.seat_bonus,
    position: 0,
    inJail: false,
    jailTurns: 0,
    jailCards: [],
    alive: true,
    goPasses: 0,
    incomeSinceGo: 0,
  }));
  const deckOf = (d: DeckName) =>
    shuffled(
      rng,
      cards.cards.filter((c) => c.deck === d).map((c) => c.id),
    );
  const state: GameState = {
    rulesVersion: config.rules_version,
    config,
    board,
    cards,
    seed,
    rng,
    round: 1,
    activeSeat: 0,
    phase: 'AWAIT_ROLL',
    players,
    tiles: board.tiles.map((_, index) => ({
      index,
      ownerId: null,
      houses: 0,
      buyoutCount: 0,
      prevOwnerId: null,
    })),
    decks: {
      chance: { draw: deckOf('chance'), discard: [] },
      community: { draw: deckOf('community'), discard: [] },
    },
    turn: { doublesInRow: 0, extraTurn: false, lastDice: null, buildTile: null, landTaxDue: false },
    pendingBuy: null,
    pendingBuyout: null,
    auction: null,
    debt: null,
    winner: null,
    actionCount: 0,
    riggedDice: [],
    monopolies: {},
  };
  const ctx: Ctx = { s: state, ev: [] };
  emit(ctx, {
    type: 'GAME_STARTED',
    payload: { order: players.map((p) => p.id), rulesVersion: config.rules_version, seed },
  });
  return { state, events: ctx.ev };
}

// ====================================================================================
// step / applyInPlace
// ====================================================================================

/** Hàm thuần: trả state mới + events, hoặc lỗi có mã (state cũ không đổi). */
export function step(state: GameState, action: Action): StepResult {
  const s = cloneState(state);
  const r = applyInPlace(s, action);
  if (!r.ok) return r;
  return { ok: true, state: s, events: r.events };
}

/**
 * Đường nhanh cho simulator: biến đổi `s` tại chỗ. Nếu lỗi thì `s` không đổi.
 * Chỉ dùng khi nắm quyền sở hữu duy nhất của `s` (sim-cli). UI/server dùng `step`.
 */
export function applyInPlace(
  s: GameState,
  action: Action,
): { ok: true; events: GameEvent[] } | { ok: false; error: EngineError } {
  const error = validate(s, action);
  if (error) return { ok: false, error };
  const ctx: Ctx = { s, ev: [] };
  s.actionCount++;
  dispatch(ctx, action);
  return { ok: true, events: ctx.ev };
}

export function cloneState(s: GameState): GameState {
  return {
    ...s,
    rng: [s.rng[0], s.rng[1], s.rng[2], s.rng[3]],
    players: s.players.map((p) => ({ ...p, jailCards: p.jailCards.slice() })),
    tiles: s.tiles.map((t) => ({ ...t })),
    decks: {
      chance: { draw: s.decks.chance.draw.slice(), discard: s.decks.chance.discard.slice() },
      community: {
        draw: s.decks.community.draw.slice(),
        discard: s.decks.community.discard.slice(),
      },
    },
    turn: { ...s.turn },
    pendingBuy: s.pendingBuy && { ...s.pendingBuy },
    pendingBuyout: s.pendingBuyout && { ...s.pendingBuyout },
    auction: s.auction && {
      ...s.auction,
      eligible: s.auction.eligible.slice(),
      bids: { ...s.auction.bids },
      prevBids: { ...s.auction.prevBids },
    },
    debt: s.debt && { ...s.debt },
    riggedDice: s.riggedDice.slice(),
    monopolies: { ...s.monopolies },
  };
}

// ====================================================================================
// Action hợp lệ
// ====================================================================================

export function legalActions(s: GameState, playerId: PlayerId): LegalAction[] {
  const p = findPlayer(s, playerId);
  if (!p || !p.alive || s.phase === 'GAME_OVER') return [];
  const isActive = active(s).id === playerId;
  const out: LegalAction[] = [];
  switch (s.phase) {
    case 'AWAIT_ROLL':
      if (!isActive) break;
      out.push({ type: 'ROLL', playerId });
      if (p.inJail && p.cash >= s.config.jail_fine) out.push({ type: 'PAY_JAIL', playerId });
      if (p.inJail && p.jailCards.length > 0) out.push({ type: 'USE_JAIL_CARD', playerId });
      break;
    case 'AWAIT_BUY_DECISION': {
      if (!isActive || !s.pendingBuy) break;
      if (p.cash >= s.pendingBuy.price) out.push({ type: 'BUY', playerId });
      out.push({ type: 'DECLINE', playerId });
      break;
    }
    case 'AUCTION_BIDDING': {
      const a = s.auction;
      if (!a || !a.eligible.includes(playerId) || playerId in a.bids) break;
      if (a.round === 1) {
        out.push({
          type: 'SUBMIT_BID',
          playerId,
          min: a.prevBids[playerId] ?? a.minBid,
          max: p.cash,
          allowPass: false,
        });
      } else {
        out.push({ type: 'SUBMIT_BID', playerId, min: a.minBid, max: p.cash, allowPass: true });
      }
      break;
    }
    case 'AWAIT_BUYOUT_DECISION':
      if (!isActive || !s.pendingBuyout) break;
      if (p.cash >= s.pendingBuyout.price) out.push({ type: 'BUYOUT', playerId });
      out.push({ type: 'SKIP_BUYOUT', playerId });
      break;
    case 'DEBT_RESOLUTION':
      if (!s.debt || s.debt.debtorId !== playerId) break;
      for (const i of ownedTiles(s, playerId)) {
        if (canSellHouseOn(s, playerId, i))
          out.push({ type: 'SELL_HOUSE', playerId, tileIndex: i });
        if (s.tiles[i]!.houses === 0)
          out.push({ type: 'CHOOSE_DISTRESS_TILE', playerId, tileIndex: i });
      }
      break;
    case 'BUILD_PHASE':
      if (!isActive) break;
      for (const i of ownedTiles(s, playerId)) {
        const def = s.board.tiles[i]!;
        const buildHere = s.config.build_mode !== 'on_landing' || s.turn.buildTile === i;
        if (buildHere && canBuildOn(s, playerId, i) && p.cash >= (def.houseCost ?? Infinity))
          out.push({ type: 'BUILD', playerId, tileIndex: i });
        if (canSellHouseOn(s, playerId, i))
          out.push({ type: 'SELL_HOUSE', playerId, tileIndex: i });
      }
      out.push({ type: 'END_TURN', playerId });
      break;
  }
  return out;
}

const PHASE_OF: Record<ActionType, readonly Phase[]> = {
  ROLL: ['AWAIT_ROLL'],
  PAY_JAIL: ['AWAIT_ROLL'],
  USE_JAIL_CARD: ['AWAIT_ROLL'],
  BUY: ['AWAIT_BUY_DECISION'],
  DECLINE: ['AWAIT_BUY_DECISION'],
  SUBMIT_BID: ['AUCTION_BIDDING'],
  BUYOUT: ['AWAIT_BUYOUT_DECISION'],
  SKIP_BUYOUT: ['AWAIT_BUYOUT_DECISION'],
  SELL_HOUSE: ['DEBT_RESOLUTION', 'BUILD_PHASE'],
  CHOOSE_DISTRESS_TILE: ['DEBT_RESOLUTION'],
  BUILD: ['BUILD_PHASE'],
  END_TURN: ['BUILD_PHASE'],
};

function validate(s: GameState, a: Action): EngineError | null {
  const fail = (code: ErrorCode, message: string): EngineError => ({ code, message });
  if (s.phase === 'GAME_OVER') return fail('GAME_OVER', 'Ván đã kết thúc');
  const p = findPlayer(s, a.playerId);
  if (!p) return fail('UNKNOWN_PLAYER', `Không có người chơi ${a.playerId}`);
  if (!p.alive) return fail('NOT_ALLOWED', 'Người chơi đã phá sản');
  if (!PHASE_OF[a.type].includes(s.phase))
    return fail('WRONG_PHASE', `${a.type} không hợp lệ ở pha ${s.phase}`);
  const legal = legalActions(s, a.playerId);
  if (legal.length === 0) {
    if (a.type === 'SUBMIT_BID' && s.auction && a.playerId in s.auction.bids)
      return fail('ALREADY_BID', 'Đã nộp giá, không sửa được');
    return fail('NOT_YOUR_TURN', 'Chưa đến lượt người chơi này');
  }
  if (a.type === 'SUBMIT_BID') {
    const la = legal.find((x) => x.type === 'SUBMIT_BID');
    if (!la || la.type !== 'SUBMIT_BID') return fail('NOT_ALLOWED', 'Không được ra giá');
    const amt = a.amount;
    const ok =
      Number.isInteger(amt) && ((amt === 0 && la.allowPass) || (amt >= la.min && amt <= la.max));
    return ok ? null : fail('INVALID_BID', `Giá ${amt} không hợp lệ (0 hoặc ${la.min}–${la.max})`);
  }
  if ('tileIndex' in a) {
    const ok = legal.some(
      (x) => x.type === a.type && 'tileIndex' in x && x.tileIndex === a.tileIndex,
    );
    return ok ? null : fail('INVALID_TILE', `${a.type} không áp dụng được cho ô ${a.tileIndex}`);
  }
  if (legal.some((x) => x.type === a.type)) return null;
  if (a.type === 'BUY' || a.type === 'BUYOUT' || a.type === 'PAY_JAIL')
    return fail('INSUFFICIENT_CASH', 'Không đủ tiền mặt');
  return fail('NOT_ALLOWED', `${a.type} không được phép lúc này`);
}

// ====================================================================================
// Xử lý action
// ====================================================================================

function dispatch(ctx: Ctx, a: Action): void {
  const { s } = ctx;
  switch (a.type) {
    case 'ROLL':
      return doRoll(ctx);
    case 'PAY_JAIL': {
      const p = active(s);
      p.cash -= s.config.jail_fine;
      emit(ctx, {
        type: 'PAID',
        payload: {
          payerId: p.id,
          creditorId: null,
          amount: s.config.jail_fine,
          reason: 'jail_fine',
        },
      });
      releaseFromJail(ctx, p, 'fine');
      return;
    }
    case 'USE_JAIL_CARD': {
      const p = active(s);
      const cardId = p.jailCards.shift()!;
      s.decks[cardById(s.cards, cardId).deck].discard.push(cardId);
      releaseFromJail(ctx, p, 'card');
      return;
    }
    case 'BUY': {
      const p = active(s);
      const { tileIndex: idx, price } = s.pendingBuy!;
      p.cash -= price;
      const t = s.tiles[idx]!;
      t.ownerId = p.id;
      t.prevOwnerId = null;
      t.buyoutCount = 0;
      s.pendingBuy = null;
      emit(ctx, { type: 'BOUGHT', payload: { playerId: p.id, tileIndex: idx, price } });
      checkMonopoly(ctx, idx);
      return enterBuild(ctx);
    }
    case 'DECLINE': {
      const p = active(s);
      const idx = s.pendingBuy!.tileIndex;
      s.pendingBuy = null;
      emit(ctx, { type: 'DECLINED', payload: { playerId: p.id, tileIndex: idx } });
      if (!s.config.auction_on_decline) return enterBuild(ctx);
      return startAuction(ctx, 'unowned', idx, aliveIds(s), auctionMinBid(s, idx), null);
    }
    case 'SUBMIT_BID': {
      const auc = s.auction!;
      auc.bids[a.playerId] = a.amount;
      emit(ctx, { type: 'BID_SUBMITTED', payload: { playerId: a.playerId } });
      if (auc.eligible.every((id) => id in auc.bids)) revealAuction(ctx);
      return;
    }
    case 'BUYOUT':
      return doBuyout(ctx);
    case 'SKIP_BUYOUT':
      s.pendingBuyout = null;
      return enterBuild(ctx);
    case 'SELL_HOUSE': {
      const p = findPlayer(s, a.playerId)!;
      const t = s.tiles[a.tileIndex]!;
      const refund = houseRefund(s, a.tileIndex);
      t.houses--;
      receive(p, refund);
      emit(ctx, {
        type: 'HOUSE_SOLD',
        payload: { playerId: p.id, tileIndex: a.tileIndex, houses: t.houses, refund },
      });
      if (s.phase === 'DEBT_RESOLUTION') checkDebt(ctx);
      return;
    }
    case 'CHOOSE_DISTRESS_TILE': {
      const eligible = aliveIds(s).filter((id) => id !== a.playerId);
      const floor = distressFloor(s, a.tileIndex);
      return startAuction(ctx, 'distress', a.tileIndex, eligible, Math.max(1, floor), a.playerId);
    }
    case 'BUILD': {
      const p = active(s);
      const t = s.tiles[a.tileIndex]!;
      const cost = s.board.tiles[a.tileIndex]!.houseCost!;
      p.cash -= cost;
      t.houses++;
      if (s.config.build_mode === 'on_landing') s.turn.buildTile = null;
      emit(ctx, {
        type: 'HOUSE_BUILT',
        payload: { playerId: p.id, tileIndex: a.tileIndex, houses: t.houses, cost },
      });
      return;
    }
    case 'END_TURN': {
      const p = active(s);
      emit(ctx, { type: 'TURN_ENDED', payload: { playerId: p.id } });
      if (s.turn.extraTurn && p.alive && !p.inJail) {
        s.turn.extraTurn = false;
        s.phase = 'AWAIT_ROLL';
        return;
      }
      return advanceTurn(ctx);
    }
  }
}

// ---------- R-03, R-11: gieo, đi, nhà tù ----------

function doRoll(ctx: Ctx): void {
  const { s } = ctx;
  const p = active(s);
  const dice = rollDice(s);
  const total = dice[0] + dice[1];
  const doubles = dice[0] === dice[1];
  s.turn.lastDice = dice;
  s.turn.buildTile = null;
  if (p.inJail) {
    emit(ctx, { type: 'DICE_ROLLED', payload: { playerId: p.id, dice, purpose: 'jail' } });
    s.turn.extraTurn = false;
    if (doubles) {
      p.inJail = false;
      p.jailTurns = 0;
      emit(ctx, { type: 'LEFT_JAIL', payload: { playerId: p.id, method: 'doubles' } });
      moveBy(ctx, p, total);
      return land(ctx);
    }
    p.jailTurns++;
    if (p.jailTurns >= 3) {
      return charge(
        ctx,
        { payerId: p.id, creditorId: null, amount: s.config.jail_fine, reason: 'jail_fine' },
        { type: 'leave_jail_move', steps: total },
      );
    }
    return enterBuild(ctx);
  }
  emit(ctx, { type: 'DICE_ROLLED', payload: { playerId: p.id, dice, purpose: 'move' } });
  if (doubles) {
    s.turn.doublesInRow++;
    if (s.turn.doublesInRow >= 3) {
      sendToJail(ctx, p, 'doubles');
      return enterBuild(ctx);
    }
  }
  s.turn.extraTurn = doubles;
  moveBy(ctx, p, total);
  land(ctx);
}

function rollDice(s: GameState): [number, number] {
  const die = () => s.riggedDice.shift() ?? 1 + nextInt(s.rng, 6);
  return [die(), die()];
}

function releaseFromJail(ctx: Ctx, p: Player, method: 'fine' | 'card'): void {
  p.inJail = false;
  p.jailTurns = 0;
  emit(ctx, { type: 'LEFT_JAIL', payload: { playerId: p.id, method } });
}

function sendToJail(ctx: Ctx, p: Player, cause: 'tile' | 'card' | 'doubles'): void {
  p.position = JAIL_INDEX;
  p.inJail = true;
  p.jailTurns = 0;
  ctx.s.turn.extraTurn = false;
  ctx.s.turn.doublesInRow = 0;
  emit(ctx, { type: 'WENT_TO_JAIL', payload: { playerId: p.id, cause } });
}

function moveBy(ctx: Ctx, p: Player, steps: number): void {
  const from = p.position;
  const raw = from + steps;
  const to = ((raw % BOARD_SIZE) + BOARD_SIZE) % BOARD_SIZE;
  const passedGo = steps > 0 && raw >= BOARD_SIZE;
  p.position = to;
  emit(ctx, { type: 'MOVED', payload: { playerId: p.id, from, to, passedGo } });
  if (passedGo) {
    // Thu nhập tính lại từ lần qua Xuất phát này (gồm cả tiền thưởng).
    p.incomeSinceGo = 0;
    receive(p, ctx.s.config.pass_go_bonus);
    p.goPasses++;
    emit(ctx, {
      type: 'PASSED_GO',
      payload: { playerId: p.id, amount: ctx.s.config.pass_go_bonus, count: p.goPasses },
    });
    // R-15: đủ N lần qua Xuất phát thì nộp thuế đất (thu ngay trước khi xử lý ô dừng chân).
    const n = ctx.s.config.land_tax_go_passes;
    if (n > 0 && p.goPasses % n === 0) ctx.s.turn.landTaxDue = true;
  }
}

function moveTo(ctx: Ctx, p: Player, to: number): void {
  const steps = (to - p.position + BOARD_SIZE) % BOARD_SIZE;
  moveBy(ctx, p, steps === 0 ? BOARD_SIZE : steps);
}

// ---------- R-04 → R-07, R-11: xử lý ô dừng chân ----------

interface LandOpts {
  rentMultiplier?: number;
  utilityDiceMultiplier?: number;
  /** E9-8: dừng ở ô trống thì được mua giảm giá theo tỉ lệ này. */
  buyDiscount?: number;
}

function land(ctx: Ctx, opts: LandOpts = {}): void {
  const { s } = ctx;
  const p = active(s);
  if (s.turn.landTaxDue) {
    s.turn.landTaxDue = false;
    return charge(
      ctx,
      { payerId: p.id, creditorId: null, amount: landTaxDue(s, p.id), reason: 'land_tax' },
      { type: 'land', ...opts },
    );
  }
  const idx = p.position;
  const def = s.board.tiles[idx]!;
  if (isOwnable(def)) {
    const t = s.tiles[idx]!;
    if (t.ownerId === null) {
      const base = basePrice(def);
      const price =
        opts.buyDiscount !== undefined ? Math.floor(base * (1 - opts.buyDiscount) + 1e-9) : base;
      s.pendingBuy = { tileIndex: idx, price };
      s.phase = 'AWAIT_BUY_DECISION';
      return;
    }
    if (t.ownerId === p.id) {
      // v0.2 (R-10): dừng ở ô đất của mình thì được xây thêm 1 nhà trong giai đoạn xây dựng.
      if (s.config.build_mode === 'on_landing' && def.kind === 'property') s.turn.buildTile = idx;
      return enterBuild(ctx);
    }
    let diceTotal = s.turn.lastDice ? s.turn.lastDice[0] + s.turn.lastDice[1] : 0;
    if (def.kind === 'utility' && opts.utilityDiceMultiplier !== undefined) {
      const dice = rollDice(s);
      emit(ctx, {
        type: 'DICE_ROLLED',
        payload: { playerId: p.id, dice, purpose: 'utility_card' },
      });
      diceTotal = dice[0] + dice[1];
    }
    const rentOpts: { multiplier?: number; utilityMultiplier?: number } = {};
    if (def.kind === 'station' && opts.rentMultiplier !== undefined)
      rentOpts.multiplier = opts.rentMultiplier;
    if (def.kind === 'utility' && opts.utilityDiceMultiplier !== undefined)
      rentOpts.utilityMultiplier = opts.utilityDiceMultiplier;
    const rent = rentFor(s, idx, diceTotal, rentOpts);
    return charge(
      ctx,
      { payerId: p.id, creditorId: t.ownerId, amount: rent, reason: 'rent', tileIndex: idx },
      { type: 'after_rent', tileIndex: idx },
    );
  }
  switch (def.kind) {
    case 'tax':
      return charge(
        ctx,
        { payerId: p.id, creditorId: null, amount: taxTileDue(s, p.id, idx), reason: 'tax' },
        AFTER_LANDING,
      );
    case 'chance':
    case 'community':
      return drawCard(ctx, def.kind);
    case 'go_to_jail':
      sendToJail(ctx, p, 'tile');
      return enterBuild(ctx);
    default:
      return enterBuild(ctx);
  }
}

function drawCard(ctx: Ctx, deckName: DeckName): void {
  const { s } = ctx;
  const p = active(s);
  const deck = s.decks[deckName];
  if (deck.draw.length === 0) {
    deck.draw = shuffled(s.rng, deck.discard);
    deck.discard = [];
  }
  const id = deck.draw.shift();
  if (id === undefined) return enterBuild(ctx);
  const card = cardById(s.cards, id);
  emit(ctx, { type: 'CARD_DRAWN', payload: { playerId: p.id, deck: deckName, cardId: id } });
  const e = card.effect;
  if (e.type === 'jail_free') {
    p.jailCards.push(id);
    return enterBuild(ctx);
  }
  deck.discard.push(id);
  switch (e.type) {
    case 'advance_to':
      moveTo(ctx, p, e.tile);
      return land(ctx);
    case 'advance_to_nearest': {
      const targets = tilesOfKind(s.board, e.kind);
      const next = targets.find((i) => i > p.position) ?? targets[0] ?? p.position;
      moveTo(ctx, p, next);
      const opts: LandOpts = {};
      if (e.rentMultiplier !== undefined) opts.rentMultiplier = e.rentMultiplier;
      if (e.utilityDiceMultiplier !== undefined)
        opts.utilityDiceMultiplier = e.utilityDiceMultiplier;
      return land(ctx, opts);
    }
    case 'move_by':
      moveBy(ctx, p, e.steps);
      return land(ctx);
    case 'collect':
      receive(p, e.amount);
      emit(ctx, {
        type: 'COLLECTED',
        payload: { playerId: p.id, amount: e.amount, source: 'card' },
      });
      return enterBuild(ctx);
    case 'pay':
      return charge(
        ctx,
        { payerId: p.id, creditorId: null, amount: e.amount, reason: 'card' },
        AFTER_LANDING,
      );
    case 'pay_each_player': {
      const queue = s.players
        .filter((o) => o.alive && o.id !== p.id)
        .map((o) => ({
          payerId: p.id,
          creditorId: o.id,
          amount: e.amount,
          reason: 'card_player' as const,
        }));
      return resumeWith(ctx, { type: 'charges', queue, then: AFTER_LANDING });
    }
    case 'collect_from_each_player': {
      const queue = s.players
        .filter((o) => o.alive && o.id !== p.id)
        .map((o) => ({
          payerId: o.id,
          creditorId: p.id,
          amount: e.amount,
          reason: 'card_player' as const,
        }));
      return resumeWith(ctx, { type: 'charges', queue, then: AFTER_LANDING });
    }
    case 'repairs': {
      let amount = 0;
      for (const t of s.tiles) {
        if (t.ownerId !== p.id) continue;
        if (t.houses === 5) amount += e.perHotel;
        else amount += t.houses * e.perHouse;
      }
      return charge(
        ctx,
        { payerId: p.id, creditorId: null, amount, reason: 'card' },
        AFTER_LANDING,
      );
    }
    case 'go_to_jail':
      sendToJail(ctx, p, 'card');
      return enterBuild(ctx);
    // ---- E9-8 đợt 1 ----
    case 'grant_poorest': {
      const poorest = rankByWorth(s)[0];
      if (poorest) bankPays(ctx, poorest, e.amount);
      return enterBuild(ctx);
    }
    case 'tax_richest': {
      const ranked = rankByWorth(s);
      const richest = ranked[ranked.length - 1];
      const others = ranked.slice(0, -1);
      if (!richest || others.length === 0) return enterBuild(ctx);
      // Chia đều phần nguyên; lẻ ra thì người giàu giữ lại. Tính trên tiền mặt nên luôn trả được.
      const each = Math.floor((richest.cash * e.rate) / others.length + 1e-9);
      const queue = others.map((o) => ({
        payerId: richest.id,
        creditorId: o.id,
        amount: each,
        reason: 'card_player' as const,
      }));
      return resumeWith(ctx, { type: 'charges', queue, then: AFTER_LANDING });
    }
    case 'auction_cheapest': {
      let best = -1;
      s.board.tiles.forEach((def, i) => {
        if (!isOwnable(def) || s.tiles[i]!.ownerId !== null) return;
        if (best < 0 || basePrice(def) < basePrice(s.board.tiles[best]!)) best = i;
      });
      if (best < 0) return enterBuild(ctx);
      return startAuction(ctx, 'unowned', best, aliveIds(s), auctionMinBid(s, best), null);
    }
    case 'advance_to_nearest_unowned': {
      for (let d = 1; d < BOARD_SIZE; d++) {
        const i = (p.position + d) % BOARD_SIZE;
        if (isOwnable(s.board.tiles[i]!) && s.tiles[i]!.ownerId === null) {
          moveTo(ctx, p, i);
          return land(ctx, { buyDiscount: e.discount });
        }
      }
      return enterBuild(ctx); // không còn ô trống: đứng yên
    }
    case 'pay_percent_all': {
      const queue = s.players
        .filter((o) => o.alive)
        .map((o) => ({
          payerId: o.id,
          creditorId: null,
          amount: Math.floor(o.cash * e.rate + 1e-9),
          reason: 'card' as const,
        }));
      return resumeWith(ctx, { type: 'charges', queue, then: AFTER_LANDING });
    }
    case 'collect_all':
      for (const o of s.players) if (o.alive) bankPays(ctx, o, e.amount);
      return enterBuild(ctx);
    case 'lottery': {
      const dice = rollDice(s);
      emit(ctx, { type: 'DICE_ROLLED', payload: { playerId: p.id, dice, purpose: 'lottery' } });
      if (dice[0] === dice[1]) bankPays(ctx, p, e.amount);
      return enterBuild(ctx);
    }
  }
}

/** Người còn sống, xếp tài sản ròng tăng dần; bằng nhau thì ai đi trước đứng trước. */
function rankByWorth(s: GameState): Player[] {
  return s.players
    .filter((p) => p.alive)
    .map((p, i) => ({ p, w: netWorth(s, p.id), i }))
    .sort((a, b) => a.w - b.w || a.i - b.i)
    .map((x) => x.p);
}

function bankPays(ctx: Ctx, p: Player, amount: number): void {
  receive(p, amount);
  emit(ctx, { type: 'COLLECTED', payload: { playerId: p.id, amount, source: 'card' } });
}

// ---------- Thanh toán, nợ (R-12), phá sản (R-13) ----------

function charge(ctx: Ctx, c: Charge, resume: Resume): void {
  const { s } = ctx;
  const payer = findPlayer(s, c.payerId)!;
  if (c.amount <= 0) return resumeWith(ctx, resume);
  if (payer.cash >= c.amount) {
    transfer(ctx, c);
    return resumeWith(ctx, resume);
  }
  s.debt = {
    debtorId: c.payerId,
    creditorId: c.creditorId,
    amount: c.amount,
    reason: c.reason,
    resume,
    ...(c.tileIndex !== undefined ? { tileIndex: c.tileIndex } : {}),
  };
  s.phase = 'DEBT_RESOLUTION';
  emit(ctx, {
    type: 'DEBT_STARTED',
    payload: { debtorId: c.payerId, creditorId: c.creditorId, amount: c.amount, reason: c.reason },
  });
  checkDebt(ctx);
}

function transfer(ctx: Ctx, c: Charge): void {
  const { s } = ctx;
  const payer = findPlayer(s, c.payerId)!;
  payer.cash -= c.amount;
  if (c.creditorId !== null) receive(findPlayer(s, c.creditorId)!, c.amount);
  if (c.reason === 'rent' && c.creditorId !== null && c.tileIndex !== undefined) {
    emit(ctx, {
      type: 'RENT_PAID',
      payload: {
        payerId: c.payerId,
        ownerId: c.creditorId,
        tileIndex: c.tileIndex,
        amount: c.amount,
      },
    });
  } else {
    emit(ctx, {
      type: 'PAID',
      payload: { payerId: c.payerId, creditorId: c.creditorId, amount: c.amount, reason: c.reason },
    });
  }
}

function checkDebt(ctx: Ctx): void {
  const { s } = ctx;
  const d = s.debt!;
  const p = findPlayer(s, d.debtorId)!;
  if (p.cash >= d.amount) {
    s.debt = null;
    transfer(ctx, {
      payerId: d.debtorId,
      creditorId: d.creditorId,
      amount: d.amount,
      reason: d.reason,
      ...(d.tileIndex !== undefined ? { tileIndex: d.tileIndex } : {}),
    });
    emit(ctx, {
      type: 'DEBT_PAID',
      payload: { debtorId: d.debtorId, creditorId: d.creditorId, amount: d.amount },
    });
    return resumeWith(ctx, d.resume);
  }
  if (ownedTiles(s, p.id).length === 0) return bankrupt(ctx);
  s.phase = 'DEBT_RESOLUTION';
}

function bankrupt(ctx: Ctx): void {
  const { s } = ctx;
  const d = s.debt!;
  const p = findPlayer(s, d.debtorId)!;
  const cash = p.cash;
  const creditor = d.creditorId !== null ? findPlayer(s, d.creditorId) : undefined;
  if (creditor && creditor.alive) receive(creditor, cash);
  p.cash = 0;
  p.alive = false;
  p.inJail = false;
  for (const cardId of p.jailCards) s.decks[cardById(s.cards, cardId).deck].discard.push(cardId);
  p.jailCards = [];
  s.debt = null;
  emit(ctx, {
    type: 'BANKRUPT',
    payload: { playerId: p.id, creditorId: d.creditorId, cashTransferred: cash },
  });
  const alive = s.players.filter((x) => x.alive);
  if (alive.length === 1) return finishGame(ctx, alive[0]!.id, 'last_standing');
  if (active(s).id === p.id) return advanceTurn(ctx);
  return resumeWith(ctx, d.resume);
}

function resumeWith(ctx: Ctx, r: Resume): void {
  const { s } = ctx;
  if (s.phase === 'GAME_OVER') return;
  switch (r.type) {
    case 'after_landing':
      return enterBuild(ctx);
    case 'after_rent':
      return offerBuyout(ctx, r.tileIndex);
    case 'leave_jail_move': {
      const p = active(s);
      p.inJail = false;
      p.jailTurns = 0;
      emit(ctx, { type: 'LEFT_JAIL', payload: { playerId: p.id, method: 'forced_fine' } });
      moveBy(ctx, p, r.steps);
      return land(ctx);
    }
    case 'charges': {
      const [first, ...rest] = r.queue;
      if (!first) return resumeWith(ctx, r.then);
      const payer = findPlayer(s, first.payerId);
      const cred = first.creditorId !== null ? findPlayer(s, first.creditorId) : null;
      if (!payer?.alive || (cred && !cred.alive))
        return resumeWith(ctx, { type: 'charges', queue: rest, then: r.then });
      return charge(ctx, first, { type: 'charges', queue: rest, then: r.then });
    }
    case 'land': {
      const opts: LandOpts = {};
      if (r.rentMultiplier !== undefined) opts.rentMultiplier = r.rentMultiplier;
      if (r.utilityDiceMultiplier !== undefined)
        opts.utilityDiceMultiplier = r.utilityDiceMultiplier;
      if (r.buyDiscount !== undefined) opts.buyDiscount = r.buyDiscount;
      return land(ctx, opts);
    }
  }
}

// ---------- R-07: mua lại bắt buộc ----------

function offerBuyout(ctx: Ctx, idx: number): void {
  const { s } = ctx;
  const p = active(s);
  const t = s.tiles[idx]!;
  if (t.ownerId === null || t.ownerId === p.id) return enterBuild(ctx);
  const blocked = t.houses >= 5 && s.config.hotel_blocks_buyout;
  const price = buyoutPrice(s, idx);
  if (!blocked && p.cash >= price) {
    s.pendingBuyout = { tileIndex: idx, price };
    s.phase = 'AWAIT_BUYOUT_DECISION';
    return;
  }
  return enterBuild(ctx);
}

function doBuyout(ctx: Ctx): void {
  const { s } = ctx;
  const buyer = active(s);
  const { tileIndex, price } = s.pendingBuyout!;
  const t = s.tiles[tileIndex]!;
  const sellerId = t.ownerId!;
  const seller = findPlayer(s, sellerId)!;
  const reclaim = t.prevOwnerId === buyer.id;
  const k = t.buyoutCount;
  buyer.cash -= price;
  receive(seller, price);
  t.prevOwnerId = sellerId;
  t.ownerId = buyer.id;
  t.buyoutCount++;
  s.pendingBuyout = null;
  emit(ctx, {
    type: 'BUYOUT',
    payload: { buyerId: buyer.id, sellerId, tileIndex, price, k, reclaim },
  });
  checkMonopoly(ctx, tileIndex);
  enterBuild(ctx);
}

// ---------- R-05, R-12: đấu giá úp ----------

function startAuction(
  ctx: Ctx,
  kind: AuctionKind,
  tileIndex: number,
  eligible: PlayerId[],
  minBid: number,
  debtorId: PlayerId | null,
): void {
  const { s } = ctx;
  const auction: Auction = {
    kind,
    tileIndex,
    eligible,
    minBid,
    bids: {},
    round: 0,
    prevBids: {},
    debtorId,
    deadline: null,
  };
  if (eligible.length === 0) return noSale(ctx, auction);
  s.auction = auction;
  s.phase = 'AUCTION_BIDDING';
  emit(ctx, {
    type: 'AUCTION_STARTED',
    payload: { kind, tileIndex, eligible: eligible.slice(), minBid, round: 0 },
  });
}

function revealAuction(ctx: Ctx): void {
  const { s } = ctx;
  const a = s.auction!;
  emit(ctx, {
    type: 'AUCTION_REVEALED',
    payload: { kind: a.kind, tileIndex: a.tileIndex, bids: { ...a.bids }, round: a.round },
  });
  let max = 0;
  for (const id of a.eligible) max = Math.max(max, a.bids[id] ?? 0);
  if (max <= 0) return noSale(ctx, a);
  const top = a.eligible.filter((id) => a.bids[id] === max);
  if (top.length === 1) return award(ctx, a, top[0]!, max, false);
  if (a.round === 0) {
    const prevBids: Record<PlayerId, number> = {};
    for (const id of top) prevBids[id] = max;
    s.auction = { ...a, eligible: top, round: 1, prevBids, bids: {} };
    emit(ctx, {
      type: 'AUCTION_STARTED',
      payload: {
        kind: a.kind,
        tileIndex: a.tileIndex,
        eligible: top.slice(),
        minBid: max,
        round: 1,
      },
    });
    return;
  }
  // Vẫn hoà: người gần nhất sau người đang đi (tính cả chính họ) thắng.
  const n = s.players.length;
  for (let i = 0; i < n; i++) {
    const id = s.players[(s.activeSeat + i) % n]!.id;
    if (top.includes(id)) return award(ctx, a, id, max, true);
  }
}

function award(ctx: Ctx, a: Auction, winnerId: PlayerId, price: number, tieBreak: boolean): void {
  const { s } = ctx;
  const w = findPlayer(s, winnerId)!;
  const t = s.tiles[a.tileIndex]!;
  w.cash -= price;
  if (a.kind === 'distress') {
    receive(findPlayer(s, a.debtorId!)!, price);
    t.prevOwnerId = a.debtorId;
  } else {
    t.prevOwnerId = null;
    t.buyoutCount = 0;
  }
  t.ownerId = winnerId;
  emit(ctx, {
    type: 'AUCTION_WON',
    payload: { kind: a.kind, tileIndex: a.tileIndex, winnerId, price, tieBreak },
  });
  checkMonopoly(ctx, a.tileIndex);
  finishAuction(ctx, a.kind);
}

function noSale(ctx: Ctx, a: Auction): void {
  const { s } = ctx;
  if (a.kind === 'unowned') {
    emit(ctx, { type: 'AUCTION_NO_SALE', payload: { tileIndex: a.tileIndex } });
  } else {
    // R-12: không ai đạt giá sàn → ngân hàng mua đúng giá sàn, ô về trống, k về 0.
    const t = s.tiles[a.tileIndex]!;
    const floor = distressFloor(s, a.tileIndex);
    receive(findPlayer(s, a.debtorId!)!, floor);
    t.ownerId = null;
    t.houses = 0;
    t.buyoutCount = 0;
    t.prevOwnerId = null;
    emit(ctx, {
      type: 'BANK_BOUGHT',
      payload: { tileIndex: a.tileIndex, price: floor, sellerId: a.debtorId! },
    });
    checkMonopoly(ctx, a.tileIndex);
  }
  finishAuction(ctx, a.kind);
}

function finishAuction(ctx: Ctx, kind: AuctionKind): void {
  ctx.s.auction = null;
  if (kind === 'unowned') return enterBuild(ctx);
  return checkDebt(ctx);
}

// ---------- R-10: độc quyền ----------

function checkMonopoly(ctx: Ctx, idx: number): void {
  const { s } = ctx;
  const group = s.board.tiles[idx]!.group;
  if (!group) return;
  const owner = s.tiles[idx]!.ownerId;
  const holder = owner !== null && ownsGroup(s, owner, group) ? owner : null;
  if (holder !== null && s.monopolies[group] !== holder) {
    emit(ctx, { type: 'MONOPOLY_FORMED', payload: { playerId: holder, group } });
  }
  s.monopolies[group] = holder;
}

// ---------- Lượt, vòng, kết thúc (R-03, R-14) ----------

function enterBuild(ctx: Ctx): void {
  if (ctx.s.phase === 'GAME_OVER') return;
  ctx.s.phase = 'BUILD_PHASE';
}

function advanceTurn(ctx: Ctx): void {
  const { s } = ctx;
  const n = s.players.length;
  const cur = s.activeSeat;
  let next = cur;
  for (let i = 1; i <= n; i++) {
    const idx = (cur + i) % n;
    if (s.players[idx]!.alive) {
      next = idx;
      break;
    }
  }
  if (next <= cur) {
    emit(ctx, { type: 'ROUND_ENDED', payload: { round: s.round, players: snapshot(s) } });
    if (s.round >= s.config.max_rounds) return finishByNetWorth(ctx);
    s.round++;
  }
  s.activeSeat = next;
  s.turn = {
    doublesInRow: 0,
    extraTurn: false,
    lastDice: null,
    buildTile: null,
    landTaxDue: false,
  };
  s.phase = 'AWAIT_ROLL';
}

function finishByNetWorth(ctx: Ctx): void {
  const ranking = rank(ctx.s);
  finishGame(ctx, ranking[0]!.id, 'max_rounds');
}

function rank(s: GameState) {
  return snapshot(s)
    .filter((p) => p.alive)
    .sort((a, b) => b.netWorth - a.netWorth || b.cash - a.cash || a.seat - b.seat);
}

function finishGame(ctx: Ctx, winnerId: PlayerId, reason: 'last_standing' | 'max_rounds'): void {
  const { s } = ctx;
  s.winner = winnerId;
  s.phase = 'GAME_OVER';
  s.pendingBuy = null;
  s.pendingBuyout = null;
  s.auction = null;
  s.debt = null;
  emit(ctx, { type: 'GAME_OVER', payload: { winnerId, reason, ranking: rank(s) } });
}

// ---------- tiện ích ----------

/** Mọi khoản tiền người chơi nhận được đều đi qua đây để tính thu nhập (thuế thu nhập). */
function receive(p: Player, amount: number): void {
  p.cash += amount;
  p.incomeSinceGo += amount;
}

function emit(ctx: Ctx, body: EventBody): void {
  ctx.ev.push({ ...body, round: ctx.s.round, seat: ctx.s.activeSeat } as GameEvent);
}

function active(s: GameState): Player {
  return s.players[s.activeSeat]!;
}

function findPlayer(s: GameState, id: PlayerId): Player | undefined {
  for (const p of s.players) if (p.id === id) return p;
  return undefined;
}

function aliveIds(s: GameState): PlayerId[] {
  return s.players.filter((p) => p.alive).map((p) => p.id);
}

const cardCache = new WeakMap<CardsDef, Map<string, CardDef>>();
function cardById(cards: CardsDef, id: string): CardDef {
  let m = cardCache.get(cards);
  if (!m) {
    m = new Map(cards.cards.map((c) => [c.id, c]));
    cardCache.set(cards, m);
  }
  const c = m.get(id);
  if (!c) throw new Error(`thẻ ${id} không tồn tại`);
  return c;
}
