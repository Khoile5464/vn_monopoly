import { legalActions, viewFor } from '@diato/engine';
import { nextActor } from '@diato/bots';
import { useEffect } from 'react';
import { ActionPanel } from './components/ActionPanel';
import { Board } from './components/Board';
import { Feedback, RulesHelp } from './components/Modals';
import { Setup } from './components/Setup';
import { Log, Players } from './components/Sidebar';
import { TileDetail } from './components/TileDetail';
import { money, playerName } from './format';
import { useGame } from './store';

export function App() {
  const { game, bots, botDelay, paused, act, selectedTile, lastReveal, error, anim } = useGame();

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

  return (
    <div className="layout">
      <Board
        view={view}
        center={
          <div className="center-inner">
            {selectedTile !== null ? (
              <TileDetail view={view} index={selectedTile} />
            ) : (
              <ActionPanel game={game} />
            )}
            {lastReveal && selectedTile === null && (
              <div className="card reveal">
                <strong>
                  Lật giá gần nhất — {view.board.tiles[lastReveal.payload.tileIndex]!.name}
                </strong>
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
        }
      />
      {modals}
      <aside className="side">
        <Controls />
        <Players view={view} />
        <Log />
      </aside>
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
