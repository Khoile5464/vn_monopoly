// Bảng hành động: chỉ hiện các action engine cho phép (legalActions).
import { basePrice, legalActions, netWorth, viewFor } from '@diato/engine';
import type { GameState, LegalAction, PlayerId } from '@diato/engine';
import { nextActor } from '@diato/bots';
import { useState } from 'react';
import { PHASE_LABEL, money, playerColor, playerName, tileName } from '../format';
import { useGame } from '../store';

export function ActionPanel({ game }: { game: GameState }) {
  const { act, bots, handoff, confirmHandoff, anim } = useGame();
  if (game.phase === 'GAME_OVER') return <GameOver game={game} />;

  const actor = nextActor(game);
  const isBot = Boolean(bots[actor]);
  const view = viewFor(game, actor);
  const legal = legalActions(game, actor);
  const active = game.players[game.activeSeat]!;
  const dice = game.turn.lastDice;
  const humans = game.players.filter((p) => !bots[p.id] && p.alive).length;

  const header = (
    <div className="turn-head">
      <span className="dot" style={{ background: playerColor(game, active.id) }} />
      <strong>Vòng {game.round}</strong> · lượt của <strong>{active.name}</strong>
      {dice && (
        <span className="dice">
          🎲 {dice[0]} + {dice[1]}
        </span>
      )}
      <div className="muted">{PHASE_LABEL[game.phase]}</div>
    </div>
  );

  if (anim.busy) {
    return (
      <div className="card actions">
        {header}
        <p className="muted">{playerName(game, active.id)} đang di chuyển…</p>
      </div>
    );
  }

  if (isBot) {
    return (
      <div className="card actions">
        {header}
        <p className="muted">{playerName(game, actor)} (bot) đang suy nghĩ…</p>
      </div>
    );
  }

  // Đấu giá úp, chơi chung một máy: che màn hình và chuyển máy cho từng người.
  if (game.phase === 'AUCTION_BIDDING' && humans > 1 && handoff !== actor) {
    return (
      <div className="card actions handoff">
        {header}
        <p>Đấu giá úp {tileName(game, game.auction!.tileIndex)}.</p>
        <p className="big-text">
          Đưa máy cho{' '}
          <strong style={{ color: playerColor(game, actor) }}>{playerName(game, actor)}</strong>
        </p>
        <button className="primary" onClick={() => confirmHandoff(actor)}>
          Tôi là {playerName(game, actor)} — xem và ra giá
        </button>
      </div>
    );
  }

  const one = (type: LegalAction['type']) => legal.find((a) => a.type === type);
  const me = game.players.find((p) => p.id === actor)!;

  return (
    <div className="card actions">
      {header}
      {actor !== active.id && (
        <p>
          Người cần quyết định:{' '}
          <strong style={{ color: playerColor(game, actor) }}>{playerName(game, actor)}</strong>
        </p>
      )}
      <p className="muted">Tiền mặt của bạn: {money(me.cash)}</p>

      {game.phase === 'AWAIT_ROLL' && (
        <div className="btns">
          {one('ROLL') && (
            <button className="primary" onClick={() => act({ type: 'ROLL', playerId: actor })}>
              {me.inJail ? 'Gieo tìm đôi để ra tù' : 'Gieo xúc xắc'}
            </button>
          )}
          {one('PAY_JAIL') && (
            <button onClick={() => act({ type: 'PAY_JAIL', playerId: actor })}>
              Nộp phạt {money(game.config.jail_fine)} để ra tù
            </button>
          )}
          {one('USE_JAIL_CARD') && (
            <button onClick={() => act({ type: 'USE_JAIL_CARD', playerId: actor })}>
              Dùng thẻ ra tù
            </button>
          )}
        </div>
      )}

      {game.phase === 'AWAIT_BUY_DECISION' && game.pendingBuy && (
        <>
          <p>
            Dừng ở <strong>{tileName(game, game.pendingBuy.tileIndex)}</strong> (đất trống).
          </p>
          <div className="btns">
            {one('BUY') ? (
              <button className="primary" onClick={() => act({ type: 'BUY', playerId: actor })}>
                Mua {money(basePrice(game.board.tiles[game.pendingBuy.tileIndex]!))}
              </button>
            ) : (
              <button disabled>
                Không đủ tiền mua (thiếu{' '}
                {money(basePrice(game.board.tiles[game.pendingBuy.tileIndex]!) - me.cash)})
              </button>
            )}
            <button onClick={() => act({ type: 'DECLINE', playerId: actor })}>
              {game.config.auction_on_decline ? 'Từ chối → đưa ra đấu giá úp' : 'Từ chối'}
            </button>
          </div>
        </>
      )}

      {game.phase === 'AUCTION_BIDDING' && <BidForm game={game} actor={actor} legal={legal} />}

      {game.phase === 'AWAIT_BUYOUT_DECISION' && game.pendingBuyout && (
        <>
          <p>
            Bạn đã trả tiền thuê. Có muốn <strong>ép mua lại</strong>{' '}
            {tileName(game, game.pendingBuyout.tileIndex)} của{' '}
            {playerName(game, game.tiles[game.pendingBuyout.tileIndex]!.ownerId)} không?
          </p>
          <div className="btns">
            <button className="primary" onClick={() => act({ type: 'BUYOUT', playerId: actor })}>
              Mua lại {money(game.pendingBuyout.price)}
            </button>
            <button onClick={() => act({ type: 'SKIP_BUYOUT', playerId: actor })}>Bỏ qua</button>
          </div>
        </>
      )}

      {game.phase === 'DEBT_RESOLUTION' && game.debt && (
        <>
          <p className="warn">
            Vỡ nợ: cần trả {money(game.debt.amount)} cho {playerName(game, game.debt.creditorId)}.
            Còn thiếu <strong>{money(Math.max(0, game.debt.amount - me.cash))}</strong>.
          </p>
          <p className="muted">
            Bán nhà cho ngân hàng, hoặc chọn một ô không có nhà để đấu giá bán tháo (bạn không được
            ra giá).
          </p>
          <div className="btns col">
            {legal.map((a) =>
              a.type === 'SELL_HOUSE' ? (
                <button key={`s${a.tileIndex}`} onClick={() => act(a)}>
                  Bán 1 nhà ở {tileName(game, a.tileIndex)}
                </button>
              ) : a.type === 'CHOOSE_DISTRESS_TILE' ? (
                <button key={`d${a.tileIndex}`} onClick={() => act(a)}>
                  Bán tháo {tileName(game, a.tileIndex)}
                </button>
              ) : null,
            )}
          </div>
        </>
      )}

      {game.phase === 'BUILD_PHASE' && (
        <>
          <div className="btns col">
            {legal
              .filter((a) => a.type === 'BUILD')
              .map((a) => (
                <button
                  key={`b${'tileIndex' in a ? a.tileIndex : ''}`}
                  className="primary"
                  onClick={() => act(a)}
                >
                  Xây nhà ở {tileName(game, (a as { tileIndex: number }).tileIndex)} (
                  {money(game.board.tiles[(a as { tileIndex: number }).tileIndex]!.houseCost ?? 0)})
                </button>
              ))}
            {legal
              .filter((a) => a.type === 'SELL_HOUSE')
              .map((a) => (
                <button
                  key={`s${'tileIndex' in a ? a.tileIndex : ''}`}
                  className="subtle"
                  onClick={() => act(a)}
                >
                  Bán 1 nhà ở {tileName(game, (a as { tileIndex: number }).tileIndex)}
                </button>
              ))}
          </div>
          <div className="btns">
            <button className="primary" onClick={() => act({ type: 'END_TURN', playerId: actor })}>
              {game.turn.extraTurn ? 'Gieo đôi — đi tiếp' : 'Kết thúc lượt'}
            </button>
          </div>
          {view.config.build_mode === 'on_landing' && (
            <p className="muted">
              Luật v0.2: chỉ xây được khi vừa dừng ở ô đất của mình (1 nhà mỗi lần).
            </p>
          )}
        </>
      )}
    </div>
  );
}

function BidForm({
  game,
  actor,
  legal,
}: {
  game: GameState;
  actor: PlayerId;
  legal: LegalAction[];
}) {
  const act = useGame((s) => s.act);
  const la = legal.find((a) => a.type === 'SUBMIT_BID');
  const [amount, setAmount] = useState('');
  if (!la || la.type !== 'SUBMIT_BID') return null;
  const a = game.auction!;
  const n = Number(amount);
  const valid = Number.isInteger(n) && n >= la.min && n <= la.max;
  return (
    <div className="bid">
      <p>
        {a.kind === 'distress' ? 'Bán tháo' : 'Đấu giá'}{' '}
        <strong>{tileName(game, a.tileIndex)}</strong> (giá gốc{' '}
        {money(basePrice(game.board.tiles[a.tileIndex]!))}).{' '}
        {a.round === 1 && 'Đấu lại do hoà: giá mới không thấp hơn giá cũ.'}
      </p>
      <p className="muted">
        Ghi giá kín, từ {money(la.min)} đến {money(la.max)}. Đã nộp: {Object.keys(a.bids).length}/
        {a.eligible.length}.
      </p>
      <div className="btns">
        <input
          type="number"
          autoFocus
          placeholder={String(la.min)}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          onKeyDown={(e) =>
            e.key === 'Enter' && valid && act({ type: 'SUBMIT_BID', playerId: actor, amount: n })
          }
        />
        <button
          className="primary"
          disabled={!valid}
          onClick={() => act({ type: 'SUBMIT_BID', playerId: actor, amount: n })}
        >
          Nộp giá kín
        </button>
        {la.allowPass && (
          <button onClick={() => act({ type: 'SUBMIT_BID', playerId: actor, amount: 0 })}>
            Bỏ qua
          </button>
        )}
      </div>
    </div>
  );
}

function GameOver({ game }: { game: GameState }) {
  const reset = useGame((s) => s.reset);
  const ranked = game.players
    .map((p) => ({ p, w: netWorth(game, p.id) }))
    .sort((a, b) => Number(b.p.alive) - Number(a.p.alive) || b.w - a.w);
  return (
    <div className="card actions">
      <h2>🏆 {playerName(game, game.winner)} thắng!</h2>
      <ol>
        {ranked.map(({ p, w }) => (
          <li key={p.id}>
            <span style={{ color: playerColor(game, p.id) }}>{p.name}</span> —{' '}
            {p.alive ? `tài sản ròng ${money(w)}` : 'phá sản'}
          </li>
        ))}
      </ol>
      <button className="primary" onClick={reset}>
        Ván mới
      </button>
    </div>
  );
}
