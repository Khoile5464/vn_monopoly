import { legalActions, viewFor } from '@diato/engine';
import { nextActor } from '@diato/bots';
import { useEffect } from 'react';
import { ActionPanel } from './components/ActionPanel';
import { Board } from './components/Board';
import { Feedback, RulesHelp } from './components/Modals';
import { Setup } from './components/Setup';
import { Log, Players } from './components/Sidebar';
import { TileDetail } from './components/TileDetail';
import { money, playerColor, playerName } from './format';
import { useGame } from './store';
import { useNarrow } from './useNarrow';

export function App() {
  const { game, bots, botDelay, paused, act, selectedTile, lastReveal, error, anim } = useGame();
  const narrow = useNarrow();

  // Bot tự chơi khi đến lượt của nó.
  useEffect(() => {
    if (!game || game.phase === 'GAME_OVER' || paused || anim.busy) return;
    const actor = nextActor(game);
    const bot = bots[actor];
    if (!bot) return;
    const timer = setTimeout(
      () => act(bot.decide(viewFor(game, actor), legalActions(game, actor))),
      botDelay,
    );
    return () => clearTimeout(timer);
  }, [game, bots, botDelay, paused, act, anim.busy]);

  const showRules = useGame((s) => s.showRules);
  const showFeedback = useGame((s) => s.showFeedback);
  const modals = (
    <>
      {showRules && <RulesHelp />}
      {showFeedback && <Feedback />}
    </>
  );

  if (!game)
    return (
      <>
        <Setup />
        {modals}
      </>
    );

  // Bàn cờ luôn hiện theo góc nhìn khán giả: giá đấu úp của mọi người bị che.
  const view = viewFor(game, 'spectator');

  const panel = (
    <div className="center-inner">
      {selectedTile !== null ? (
        <TileDetail view={view} index={selectedTile} />
      ) : (
        <ActionPanel game={game} />
      )}
      {lastReveal && selectedTile === null && (
        <div className="card reveal">
          <strong>Lật giá gần nhất — {view.board.tiles[lastReveal.payload.tileIndex]!.name}</strong>
          <div>
            {Object.entries(lastReveal.payload.bids).map(([id, b]) => (
              <span key={id} className="chip static">
                {playerName(view, id)}: {b ? money(b) : 'bỏ qua'}
              </span>
            ))}
          </div>
        </div>
      )}
      {error && <div className="card warn">{error}</div>}
    </div>
  );

  // Điện thoại: bàn cờ chiếm cả bề ngang, giữa bàn chỉ hiện tóm tắt lượt;
  // bảng hành động nằm ngay dưới bàn cờ để bấm bằng ngón cái.
  if (narrow)
    return (
      <div className="layout narrow">
        <Board view={view} center={<TurnSummary />} />
        <div className="panel">{panel}</div>
        {modals}
        <Controls />
        <Players view={view} />
        <details className="card log-wrap">
          <summary>Nhật ký ván</summary>
          <Log />
        </details>
      </div>
    );

  return (
    <div className="layout">
      <Board view={view} center={panel} />
      {modals}
      <aside className="side">
        <Controls />
        <Players view={view} />
        <Log />
      </aside>
    </div>
  );
}

/** Tóm tắt giữa bàn cờ trên điện thoại: vòng, người đang đi, xúc xắc. */
function TurnSummary() {
  const game = useGame((s) => s.game)!;
  const active = game.players[game.activeSeat]!;
  const dice = game.turn.lastDice;
  return (
    <div className="summary">
      <div className="muted">Vòng {game.round}</div>
      <div>
        <span className="dot" style={{ background: playerColor(game, active.id) }} />{' '}
        <strong>{active.name}</strong>
      </div>
      {dice && (
        <div className="dice-big">
          🎲 {dice[0]} + {dice[1]}
        </div>
      )}
    </div>
  );
}

function Controls() {
  const { setShowRules, setShowFeedback } = useGame();
  const { botDelay, setBotDelay, paused, togglePause, reset, rulesKey, camera, toggleCamera } =
    useGame();
  return (
    <div className="card controls">
      <span className="muted">Luật {rulesKey}</span>
      <label>
        Tốc độ bot
        <select value={botDelay} onChange={(e) => setBotDelay(Number(e.target.value))}>
          <option value={1200}>Chậm</option>
          <option value={500}>Vừa</option>
          <option value={120}>Nhanh</option>
          <option value={0}>Tức thì</option>
        </select>
      </label>
      <label>
        <input type="checkbox" checked={camera} onChange={toggleCamera} /> Camera theo quân
      </label>
      <button onClick={togglePause}>{paused ? '▶ Tiếp tục' : '⏸ Tạm dừng'}</button>
      <button onClick={() => setShowRules(true)}>📖 Luật chơi</button>
      <button onClick={() => setShowFeedback(true)}>💬 Góp ý / báo lỗi</button>
      <button
        className="subtle"
        onClick={() => confirm('Bỏ ván này và về màn hình tạo ván?') && reset()}
      >
        Ván mới
      </button>
    </div>
  );
}
