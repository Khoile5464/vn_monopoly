// E4-2: bảng kết quả cuối ván — thứ hạng, tài sản ròng tách theo phần, số vòng, thời gian chơi.
import { netWorth, ownedTiles, propertyValue } from '@diato/engine';
import type { GameState } from '@diato/engine';
import { money, playerColor, playerName } from '../format';
import { statsOf } from '../stats';
import { useGame } from '../store';

function duration(fromIso: string | undefined): string | null {
  if (!fromIso) return null;
  const mins = Math.round((Date.now() - Date.parse(fromIso)) / 60000);
  if (!Number.isFinite(mins) || mins < 0) return null;
  if (mins < 60) return `${Math.max(1, mins)} phút`;
  return `${Math.floor(mins / 60)} giờ ${mins % 60} phút`;
}

const MEDAL = ['🥇', '🥈', '🥉'];

export function Results({ game }: { game: GameState }) {
  const { reset, stats, session, setShowFeedback } = useGame();
  const alive = game.players.filter((p) => p.alive);
  const ranked = game.players
    .map((p) => ({ p, w: netWorth(game, p.id), s: statsOf(stats, p.id) }))
    .sort(
      (a, b) =>
        Number(b.p.alive) - Number(a.p.alive) ||
        b.w - a.w ||
        b.p.cash - a.p.cash ||
        (b.s.bankruptRound ?? 0) - (a.s.bankruptRound ?? 0),
    );
  const reason =
    alive.length === 1
      ? 'Những người khác đã phá sản.'
      : `Hết ${game.config.max_rounds} vòng, xếp hạng theo tài sản ròng.`;
  const time = duration(session?.startedAt);

  return (
    <div className="card results">
      <h2>🏆 {playerName(game, game.winner)} thắng!</h2>
      <p className="muted">
        {reason} Chơi {Math.min(game.round, game.config.max_rounds)} vòng
        {time ? ` · khoảng ${time}` : ''}.
      </p>
      <ol className="ranking">
        {ranked.map(({ p, w, s }, i) => {
          const land = p.alive ? propertyValue(game, p.id) : 0;
          return (
            <li key={p.id} className={p.alive ? '' : 'dead'}>
              <div className="rhead">
                <span className="rank">{MEDAL[i] ?? `${i + 1}.`}</span>
                <span className="dot" style={{ background: playerColor(game, p.id) }} />
                <strong>{p.name}</strong>
                <span className="cash">
                  {p.alive ? money(w) : `phá sản ở vòng ${s.bankruptRound ?? '?'}`}
                </span>
              </div>
              {p.alive && (
                <div className="pmeta">
                  Tiền mặt {money(p.cash)} · đất + nhà {money(land)} ·{' '}
                  {ownedTiles(game, p.id).length} ô
                </div>
              )}
              <div className="pmeta">
                Thu tiền thuê {money(s.rentReceived)} · trả tiền thuê {money(s.rentPaid)}
                {(s.buyouts > 0 || s.boughtOut > 0) && (
                  <>
                    {' '}
                    · mua lại {s.buyouts} lần ({money(s.buyoutSpent)}) · bị mua lại {s.boughtOut}{' '}
                    lần ({money(s.buyoutEarned)})
                  </>
                )}
                {s.auctionsWon > 0 && <> · thắng {s.auctionsWon} cuộc đấu giá</>}
              </div>
            </li>
          );
        })}
      </ol>
      <p className="muted">Tài sản ròng = tiền mặt + giá gốc đất + giá xây nhà.</p>
      <div className="btns">
        <button className="primary" onClick={reset}>
          Ván mới
        </button>
        <button onClick={() => setShowFeedback(true)}>💬 Góp ý về ván này</button>
      </div>
    </div>
  );
}
