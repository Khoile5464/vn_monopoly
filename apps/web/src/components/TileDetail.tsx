import { buyoutPrice, distressFloor, rentFor, taxTileDue } from '@diato/engine';
import type { PlayerView } from '@diato/engine';
import { GROUP_COLORS, money, playerName } from '../format';
import { useGame } from '../store';

function specialText(view: PlayerView, index: number): string {
  const def = view.board.tiles[index]!;
  if (def.kind !== 'tax') return 'Ô đặc biệt.';
  if (def.taxType === 'asset' && view.config.asset_tax_rate > 0)
    return `Dừng ở đây: nộp ${Math.round(view.config.asset_tax_rate * 100)}% tổng giá gốc đất + giá xây nhà đang sở hữu (không tính tiền mặt). Mức của từng người: ${view.players
      .filter((p) => p.alive)
      .map((p) => `${p.name} ${money(taxTileDue(view, p.id, index))}`)
      .join(', ')}.`;
  if (
    def.taxType === 'income' &&
    view.config.income_tax_rate > 0 &&
    view.config.income_tax_base === 'cash'
  )
    return `Dừng ở đây: nộp ${Math.round(view.config.income_tax_rate * 100)}% tiền mặt đang có. Mức của từng người: ${view.players
      .filter((p) => p.alive)
      .map((p) => `${p.name} ${money(taxTileDue(view, p.id, index))}`)
      .join(', ')}.`;
  if (def.taxType === 'income' && view.config.income_tax_rate > 0)
    return `Dừng ở đây: nộp ${Math.round(view.config.income_tax_rate * 100)}% tổng tiền đã nhận kể từ lần qua Xuất phát gần nhất (tiền thuê, thưởng Xuất phát, thẻ, bán đất/nhà). Mức của từng người: ${view.players
      .filter((p) => p.alive)
      .map((p) => `${p.name} ${money(taxTileDue(view, p.id, index))}`)
      .join(', ')}.`;
  return `Dừng ở đây: nộp ${money(def.amount ?? 0)} cho ngân hàng.`;
}

export function TileDetail({ view, index }: { view: PlayerView; index: number }) {
  const close = () => useGame.getState().selectTile(null);
  const def = view.board.tiles[index]!;
  const t = view.tiles[index]!;
  const ownable = def.kind === 'property' || def.kind === 'station' || def.kind === 'utility';
  return (
    <div className="card detail">
      <div
        className="detail-head"
        style={{ ['--band' as string]: def.group ? GROUP_COLORS[def.group] : '#888' }}
      >
        <strong>{def.name}</strong>
        <button className="link" onClick={close}>
          Đóng ✕
        </button>
      </div>
      {ownable ? (
        <table>
          <tbody>
            <tr>
              <td>Giá gốc</td>
              <td>{money(def.price ?? 0)}</td>
            </tr>
            <tr>
              <td>Chủ</td>
              <td>{playerName(view, t.ownerId)}</td>
            </tr>
            {def.kind === 'property' && (
              <>
                <tr>
                  <td>Nhà</td>
                  <td>{t.houses === 5 ? 'Khách sạn' : t.houses}</td>
                </tr>
                <tr>
                  <td>Giá xây 1 nhà</td>
                  <td>{money(def.houseCost ?? 0)}</td>
                </tr>
                <tr>
                  <td>Bảng thuê</td>
                  <td>
                    {def.rent?.map((r, i) => (
                      <span key={i} className={i === t.houses ? 'hl' : ''}>
                        {i === 5 ? 'KS' : `${i}n`}: {money(r)}{' '}
                      </span>
                    ))}
                  </td>
                </tr>
              </>
            )}
            {def.kind === 'station' && (
              <tr>
                <td>Thuê theo số bến</td>
                <td>{def.rent?.map(money).join(' / ')}</td>
              </tr>
            )}
            {def.kind === 'utility' && (
              <tr>
                <td>Thuê</td>
                <td>4 × xúc xắc (1 công ty) · 10 × xúc xắc (2 công ty)</td>
              </tr>
            )}
            {t.ownerId && (
              <>
                <tr>
                  <td>Tiền thuê hiện tại</td>
                  <td>
                    {def.kind === 'utility' ? 'theo xúc xắc' : money(rentFor(view, index, 0))}
                  </td>
                </tr>
                <tr>
                  <td>Đã bị mua lại (k)</td>
                  <td>{t.buyoutCount} lần</td>
                </tr>
                <tr>
                  <td>Giá mua lại kế tiếp</td>
                  <td>
                    {t.houses === 5 && view.config.hotel_blocks_buyout
                      ? 'Không mua lại được (khách sạn)'
                      : money(buyoutPrice(view, index))}
                  </td>
                </tr>
                <tr>
                  <td>Giá sàn nếu bán tháo</td>
                  <td>{money(distressFloor(view, index))}</td>
                </tr>
              </>
            )}
          </tbody>
        </table>
      ) : (
        <p className="muted">{specialText(view, index)}</p>
      )}
    </div>
  );
}
