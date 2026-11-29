import { parseRules } from '@diato/engine';
import type { RulesConfig } from '@diato/engine';
import { rulesPresets } from '@diato/rules-data';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { money } from '../format';
import { buildReport } from '../session';
import { useGame } from '../store';

function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div className="modal-backdrop" onClick={onClose} role="presentation">
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <strong>{title}</strong>
          <button className="link" onClick={onClose}>
            Đóng ✕
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

const pct = (x: number) => `${Math.round(x * 100)}%`;

/** Luật chơi tóm tắt, con số lấy thẳng từ bộ luật đang dùng (không viết cứng). */
export function RulesHelp() {
  const { game, rulesKey, setShowRules } = useGame();
  const c: RulesConfig = game?.config ?? parseRules(rulesPresets[rulesKey] ?? rulesPresets['v0.4']);
  const onLanding = c.build_mode === 'on_landing';
  return (
    <Modal
      title={`Luật chơi nhanh (bộ luật ${c.rules_version})`}
      onClose={() => setShowRules(false)}
    >
      <h3>Mục tiêu</h3>
      <p>
        {game ? `Chơi tối đa ${c.max_rounds} vòng.` : 'Chơi tới giới hạn số vòng bạn chọn.'} Hết số
        vòng, ai có <b>tài sản ròng</b> lớn nhất thắng (tiền mặt + giá gốc đất + giá xây nhà). Ai
        còn lại cuối cùng khi người khác phá sản cũng thắng.
      </p>
      <h3>Mỗi lượt</h3>
      <ul>
        <li>Gieo 2 xúc xắc và đi. Qua ô Xuất phát nhận {money(c.pass_go_bonus)}.</li>
        <li>Gieo ra đôi được đi thêm lượt. Ra đôi 3 lần liền thì vào tù.</li>
      </ul>
      <h3>Dừng ở đất trống</h3>
      <ul>
        <li>Mua với giá in trên ô, hoặc từ chối.</li>
        {c.auction_on_decline && (
          <li>
            Từ chối thì ô được đem ra <b>đấu giá úp</b>: mọi người (kể cả bạn) ghi giá kín cùng lúc,
            giá cao nhất thắng và trả đúng giá mình ghi. Từ chối để mua rẻ hơn là một chiến thuật,
            nhưng có thể bị người khác hớt mất.
          </li>
        )}
      </ul>
      <h3>Dừng ở đất của người khác</h3>
      <ul>
        <li>
          Trả tiền thuê.
          {c.monopoly_rent_all
            ? ' Chủ có đủ bộ màu thì mọi ô trong bộ thu tiền thuê ×2, kể cả ô có nhà.'
            : ' Chủ có đủ bộ màu thì ô chưa xây thu tiền thuê ×2.'}
        </li>
        <li>
          Trả xong, bạn được quyền <b>ép mua lại</b> ô đó, chủ đất bắt buộc phải bán. Giá ={' '}
          {c.buyout_houses_scaled ? '(giá gốc + giá nhà)' : 'giá gốc'} × {c.buyout_base} × (1 +{' '}
          {c.buyout_step} × số lần ô đã bị mua lại){c.buyout_houses_scaled ? '' : ' + giá nhà'}. Ô
          càng bị mua lại nhiều càng đắt.
        </li>
        {c.hotel_blocks_buyout && <li>Ô có khách sạn không bị mua lại.</li>}
      </ul>
      <h3>Xây nhà</h3>
      <p>
        {onLanding
          ? 'Mỗi lần dừng đúng ô đất của mình, bạn được xây thêm 1 nhà ở ô đó. 4 nhà rồi xây tiếp thành khách sạn.'
          : 'Có đủ bộ màu thì được xây nhà, xây đều giữa các ô trong bộ.'}
      </p>
      <h3>Ô thuế</h3>
      <ul>
        <li>
          Thuế thu nhập:{' '}
          {c.income_tax_rate > 0
            ? c.income_tax_base === 'cash'
              ? `${pct(c.income_tax_rate)} tiền mặt đang có.`
              : `${pct(c.income_tax_rate)} số tiền bạn nhận được kể từ lần qua Xuất phát gần nhất.`
            : '200.'}
        </li>
        <li>
          Thuế tài sản:{' '}
          {c.asset_tax_rate > 0
            ? `${pct(c.asset_tax_rate)} tổng giá gốc đất + giá xây nhà bạn đang có.`
            : '100.'}
        </li>
      </ul>
      <h3>Vỡ nợ</h3>
      <p>
        Không đủ tiền trả: bán nhà cho ngân hàng (nhận {pct(c.house_sell_ratio)} giá xây), hoặc đem
        một ô ra <b>bán tháo</b>. Bán tháo là đấu giá úp mà bạn không được ra giá, giá sàn{' '}
        {pct(c.mortgage_ratio)} giá gốc; không ai mua thì ngân hàng mua đúng giá sàn. Hết đất mà vẫn
        thiếu thì phá sản.
      </p>
      <h3>Nhà tù</h3>
      <p>
        Nộp {money(c.jail_fine)}, dùng thẻ ra tù, hoặc gieo tìm đôi (tối đa 3 lượt). Trong tù vẫn
        thu tiền thuê bình thường.
      </p>
    </Modal>
  );
}

const FEEDBACK_URL = import.meta.env.VITE_FEEDBACK_URL as string | undefined;

export function Feedback() {
  const { game, session, log, setShowFeedback } = useGame();
  const [note, setNote] = useState('');
  const [copied, setCopied] = useState(false);
  const report = () => buildReport({ note, session, game, log });
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(report());
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };
  return (
    <Modal title="Góp ý / báo lỗi" onClose={() => setShowFeedback(false)}>
      <p>
        Cảm ơn bạn chơi thử! Viết cảm nhận hoặc lỗi gặp phải. Nút dưới sẽ sao chép ghi chú kèm dữ
        liệu ván, để đội làm game phát lại đúng ván bạn vừa chơi.
      </p>
      <textarea
        rows={6}
        className="note"
        placeholder="Ví dụ: Tôi không hiểu vì sao bị trừ tiền ở vòng 12… / Đấu giá hơi khó hiểu…"
        value={note}
        onChange={(e) => {
          setNote(e.target.value);
          setCopied(false);
        }}
      />
      <div className="btns">
        <button className="primary" onClick={copy}>
          {copied ? 'Đã sao chép ✓' : 'Sao chép góp ý + dữ liệu ván'}
        </button>
        {FEEDBACK_URL && (
          <a className="button-link" href={FEEDBACK_URL} target="_blank" rel="noreferrer">
            Mở form góp ý ↗
          </a>
        )}
      </div>
      <p className="muted">
        {FEEDBACK_URL
          ? 'Sao chép rồi dán vào ô cuối của form góp ý.'
          : 'Sao chép rồi gửi cho người đã mời bạn chơi thử (tin nhắn hoặc email).'}{' '}
        Dữ liệu ván chỉ gồm tên ghế, các nước đi và nhật ký ván.
      </p>
    </Modal>
  );
}
