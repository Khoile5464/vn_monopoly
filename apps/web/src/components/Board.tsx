import type { PlayerView } from '@diato/engine';
import type { ReactNode } from 'react';
import { nextActor } from '@diato/bots';
import { GROUP_COLORS, money, playerColor } from '../format';
import { useGame } from '../store';

/** Vị trí ô trên lưới 11×11: ô 0 ở góc dưới phải, đi ngược chiều kim đồng hồ. */
function gridPos(i: number): { row: number; col: number } {
  if (i <= 10) return { row: 11, col: 11 - i };
  if (i <= 20) return { row: 11 - (i - 10), col: 1 };
  if (i <= 30) return { row: 1, col: 1 + (i - 20) };
  return { row: 1 + (i - 30), col: 11 };
}

const KIND_ICON: Record<string, string> = {
  go: '⟲',
  chance: '?',
  community: '✉',
  tax: '₫',
  jail: '▦',
  free_parking: 'P',
  go_to_jail: '⛓',
  station: '🚌',
  utility: '⚡',
};

function taxLabel(view: PlayerView, type: 'income' | 'asset' | undefined, fixed: number): string {
  if (type === 'asset' && view.config.asset_tax_rate > 0)
    return `−${Math.round(view.config.asset_tax_rate * 100)}% đất+nhà`;
  if (type === 'income' && view.config.income_tax_rate > 0)
    return `−${Math.round(view.config.income_tax_rate * 100)}% ${view.config.income_tax_base === 'cash' ? 'tiền mặt' : 'thu nhập'}`;
  return `−${money(fixed)}`;
}

const ZOOM = 1.6;

export function Board({ view, center }: { view: PlayerView; center: ReactNode }) {
  const selectTile = useGame((s) => s.selectTile);
  const selected = useGame((s) => s.selectedTile);
  const anim = useGame((s) => s.anim);
  const camera = useGame((s) => s.camera);
  const game = useGame((s) => s.game);
  const bots = useGame((s) => s.bots);
  const lastLog = useGame((s) => s.log[s.log.length - 1]);

  // Camera: phóng to vào ô đang diễn ra hành động khi quân di chuyển hoặc bot đang chơi;
  // thu nhỏ toàn bàn khi tới lượt người thật quyết định.
  const humanTurn =
    game !== null && game.phase !== 'GAME_OVER' && !bots[nextActor(game)] && !anim.busy;
  const zoomed = camera && anim.focus !== null && !humanTurn && selected === null;
  let transform = 'none';
  if (zoomed) {
    const { row, col } = gridPos(anim.focus!);
    const fx = (col - 0.5) / 11;
    const fy = (row - 0.5) / 11;
    const clamp = (v: number) => Math.min(0, Math.max(1 - ZOOM, v));
    const tx = clamp(0.5 - fx * ZOOM) * 100;
    const ty = clamp(0.5 - fy * ZOOM) * 100;
    transform = `translate(${tx}%, ${ty}%) scale(${ZOOM})`;
  }

  return (
    <div className="viewport">
      {lastLog && (
        <div className="banner" key={lastLog.id}>
          <span className="lround">V{lastLog.round}</span> {lastLog.text}
        </div>
      )}
      <div
        className="board"
        style={{
          transform,
          // Khi quân đang bước: camera trượt đều cùng nhịp với quân thay vì đuổi theo sau.
          ...(anim.walkMs !== null ? { transition: `transform ${anim.walkMs}ms linear` } : {}),
        }}
      >
        {view.board.tiles.map((def, i) => {
          const t = view.tiles[i]!;
          const { row, col } = gridPos(i);
          const here = view.players.filter((p) => p.alive && (anim.pos[p.id] ?? p.position) === i);
          const owner = t.ownerId;
          return (
            <button
              key={i}
              className={`tile${selected === i ? ' selected' : ''}${i % 10 === 0 ? ' corner' : ''}${anim.focus === i ? ' focus' : ''}`}
              style={{
                gridRow: row,
                gridColumn: col,
                boxShadow: owner ? `inset 0 0 0 3px ${playerColor(view, owner)}` : undefined,
              }}
              onClick={() => selectTile(selected === i ? null : i)}
              title={def.name}
            >
              {def.group && (
                <span className="band" style={{ background: GROUP_COLORS[def.group] }} />
              )}
              <span className="tname">
                {KIND_ICON[def.kind] ? <span className="icon">{KIND_ICON[def.kind]} </span> : null}
                {def.name}
              </span>
              {def.price !== undefined && !owner && (
                <span className="price">{money(def.price)}</span>
              )}
              {owner && (
                <span className="owned" style={{ color: playerColor(view, owner) }}>
                  {t.houses === 5 ? '🏨' : '🏠'.repeat(t.houses)}
                  {t.buyoutCount > 0 && <span className="kbadge">k{t.buyoutCount}</span>}
                </span>
              )}
              {def.kind === 'tax' && (
                <span className="price">{taxLabel(view, def.taxType, def.amount ?? 0)}</span>
              )}
              <span className="tokens">
                {here.map((p) => (
                  <span
                    key={p.id}
                    className={`token${view.players[view.activeSeat]?.id === p.id ? ' active' : ''}`}
                    style={{ background: playerColor(view, p.id) }}
                    title={p.name}
                  >
                    {p.name.slice(0, 1)}
                  </span>
                ))}
              </span>
            </button>
          );
        })}
        <div className="center">{center}</div>
      </div>
    </div>
  );
}
