import { useState } from 'react';
import { PLAYER_COLORS } from '../format';
import { loadSession } from '../session';
import { RULE_OPTIONS, useGame } from '../store';
import type { SeatConfig } from '../store';

const DEFAULT_SEATS: SeatConfig[] = [
  { name: 'Bạn', isBot: false },
  { name: 'Bot An', isBot: true },
  { name: 'Bot Bình', isBot: true },
  { name: 'Bot Chi', isBot: true },
  { name: 'Bot Dũng', isBot: true },
  { name: 'Bot Hà', isBot: true },
];

export function Setup() {
  const start = useGame((s) => s.start);
  const resume = useGame((s) => s.resume);
  const setShowRules = useGame((s) => s.setShowRules);
  const [saved] = useState(() => loadSession());
  const [count, setCount] = useState(4);
  const [seats, setSeats] = useState(DEFAULT_SEATS);
  const [rules, setRules] = useState<string>('v0.3');
  const [maxRounds, setMaxRounds] = useState(40);
  const [seed, setSeed] = useState(() => Math.random().toString(36).slice(2, 8));

  const update = (i: number, patch: Partial<SeatConfig>) =>
    setSeats(seats.map((s, j) => (j === i ? { ...s, ...patch } : s)));

  return (
    <div className="setup">
      <h1>
        Cờ Tỷ Phú Địa Tô <span className="tag">bản thử nghiệm</span>
      </h1>
      {saved && (
        <div className="card resume">
          <p>
            Bạn có một ván đang chơi dở ({saved.seats.length} người, luật {saved.rulesKey},{' '}
            {saved.actions.length} nước đi).
          </p>
          <button className="primary" onClick={() => resume()}>
            ▶ Chơi tiếp ván đang dở
          </button>
        </div>
      )}
      <button className="link left" onClick={() => setShowRules(true)}>
        📖 Xem luật chơi nhanh
      </button>
      <p className="muted">
        Bản thử nghiệm (khối xám). Chơi chung một máy, ghế nào cũng có thể để bot chơi.
      </p>

      <label className="field">
        Số người chơi
        <select value={count} onChange={(e) => setCount(Number(e.target.value))}>
          {[3, 4, 5, 6].map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </label>

      <div className="seats">
        {seats.slice(0, count).map((s, i) => (
          <div className="seat" key={i}>
            <span className="dot" style={{ background: PLAYER_COLORS[i] }} />
            <input value={s.name} onChange={(e) => update(i, { name: e.target.value })} />
            <label>
              <input
                type="checkbox"
                checked={s.isBot}
                onChange={(e) => update(i, { isBot: e.target.checked })}
              />{' '}
              Bot
            </label>
          </div>
        ))}
      </div>

      <label className="field">
        Bộ luật
        <select
          value={rules}
          onChange={(e) => {
            setRules(e.target.value);
            useGame.setState({ rulesKey: e.target.value });
          }}
        >
          {RULE_OPTIONS.map((r) => (
            <option key={r.key} value={r.key}>
              {r.label}
            </option>
          ))}
        </select>
      </label>

      <label className="field">
        Giới hạn số vòng (hết thì xếp theo tài sản ròng)
        <input
          type="number"
          min={5}
          max={200}
          value={maxRounds}
          onChange={(e) => setMaxRounds(Math.max(5, Number(e.target.value) || 40))}
        />
      </label>

      <label className="field">
        Seed (cùng seed = cùng xúc xắc, dùng để tái hiện lỗi)
        <input value={seed} onChange={(e) => setSeed(e.target.value)} />
      </label>

      <button
        className="primary big"
        onClick={() => start(seats.slice(0, count), rules, seed, maxRounds)}
      >
        Bắt đầu ván
      </button>
    </div>
  );
}
