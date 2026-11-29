// Lưu ván để chơi tiếp sau khi tải lại trang, và để đính kèm vào báo lỗi.
// Ván = cấu hình + seed + danh sách action (ADR-001): phát lại luôn ra đúng ván đó.
import type { Action, GameState } from '@diato/engine';
import type { LogEntry, SeatConfig } from './store';

export interface Session {
  v: 1;
  rulesKey: string;
  seed: string;
  maxRounds: number;
  seats: SeatConfig[];
  actions: Action[];
  startedAt: string;
}

const KEY = 'diato.session.v1';

export function saveSession(s: Session): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // Chế độ riêng tư / bộ nhớ đầy: bỏ qua, ván vẫn chơi bình thường.
  }
}

export function loadSession(): Session | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Session;
    return s.v === 1 && Array.isArray(s.actions) ? s : null;
  } catch {
    return null;
  }
}

export function clearSession(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // bỏ qua
  }
}

/** Nội dung báo cáo gửi kèm góp ý / báo lỗi: đủ để đội kỹ thuật phát lại đúng ván. */
export function buildReport(opts: {
  note: string;
  session: Session | null;
  game: GameState | null;
  log: LogEntry[];
  error?: string;
}): string {
  const { note, session, game, log, error } = opts;
  const lines = [
    '=== Góp ý / báo lỗi — Cờ Tỷ Phú Địa Tô (bản thử nghiệm) ===',
    `Thời điểm: ${new Date().toISOString()}`,
    `Trình duyệt: ${navigator.userAgent}`,
    '',
    'Ghi chú của người chơi:',
    note.trim() || '(không có)',
  ];
  if (error) lines.push('', 'Lỗi:', error);
  if (game) {
    lines.push(
      '',
      `Luật: ${game.rulesVersion} · Vòng: ${game.round} · Pha: ${game.phase} · Số action: ${game.actionCount}`,
    );
  }
  if (log.length) {
    lines.push('', 'Nhật ký gần nhất:', ...log.slice(-25).map((l) => `V${l.round} ${l.text}`));
  }
  if (session) lines.push('', 'Dữ liệu phát lại (đừng sửa):', JSON.stringify(session));
  return lines.join('\n');
}
