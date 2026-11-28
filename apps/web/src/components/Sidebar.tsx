import { landTaxDue, netWorth, ownedTiles } from '@diato/engine';
import type { PlayerView } from '@diato/engine';
import { useEffect, useRef } from 'react';
import { money, playerColor, tileName } from '../format';
import { useGame } from '../store';

export function Players({ view }: { view: PlayerView }) {
  const bots = useGame((s) => s.bots);
  const selectTile = useGame((s) => s.selectTile);
  return (
    <div className="card players">
      {view.players.map((p, i) => {
        const tiles = ownedTiles(view, p.id);
        return (
          <div
            key={p.id}
            className={`prow${i === view.activeSeat ? ' active' : ''}${p.alive ? '' : ' dead'}`}
          >
            <div className="pline">
              <span className="dot" style={{ background: playerColor(view, p.id) }} />
              <strong>{p.name}</strong>
              {bots[p.id] && <span className="tag">bot</span>}
              {p.inJail && <span className="tag warn">trong tù</span>}
              {p.jailCards.length > 0 && <span className="tag">thẻ ra tù</span>}
              <span className="cash">{p.alive ? money(p.cash) : 'phá sản'}</span>
            </div>
            {p.alive && (
              <div className="pmeta">
                Tài sản ròng {money(netWorth(view, p.id))} · {tiles.length} ô
                {view.config.income_tax_rate > 0 && (
                  <> · thu nhập từ lần qua Xuất phát {money(p.incomeSinceGo)}</>
                )}
                {view.config.land_tax_go_passes > 0 && (
                  <>
                    {' '}
                    · qua Xuất phát {p.goPasses} lần (nộp thuế đất {money(landTaxDue(view, p.id))}{' '}
                    sau{' '}
                    {view.config.land_tax_go_passes - (p.goPasses % view.config.land_tax_go_passes)}{' '}
                    lần nữa)
                  </>
                )}
                <div className="chips">
                  {tiles.map((t) => (
                    <button key={t} className="chip" onClick={() => selectTile(t)}>
                      {tileName(view, t)}
                      {view.tiles[t]!.houses > 0 &&
                        ` ${view.tiles[t]!.houses === 5 ? 'KS' : `${view.tiles[t]!.houses}n`}`}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function Log() {
  const log = useGame((s) => s.log);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.scrollTo({ top: ref.current.scrollHeight });
  }, [log[log.length - 1]?.id]);
  return (
    <div className="card log" ref={ref}>
      {log.map((l) => (
        <div key={l.id} className={`lline k-${l.kind}`}>
          <span className="lround">V{l.round}</span> {l.text}
        </div>
      ))}
    </div>
  );
}
