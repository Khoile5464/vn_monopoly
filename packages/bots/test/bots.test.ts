import { defaultBoard, defaultCards, defaultRules } from '@diato/rules-data';
import { parseBoard, parseCards, parseRules } from '@diato/engine';
import { describe, expect, it } from 'vitest';
import { basicBot, playGame, randomBot } from '../src';

const config = parseRules(defaultRules);
const board = parseBoard(defaultBoard);
const cards = parseCards(defaultCards);

describe('E3-3 bot basic', () => {
  it('1.000 ván toàn bot basic (3–6 người) không lỗi, không treo; p99 mỗi quyết định dưới 50 ms', () => {
    const times: number[] = [];
    for (let i = 0; i < 1000; i++) {
      const n = 3 + (i % 4);
      const bots = Array.from({ length: n }, () => {
        const b = basicBot();
        return {
          name: b.name,
          decide: (v: Parameters<typeof b.decide>[0], l: Parameters<typeof b.decide>[1]) => {
            const t0 = performance.now();
            const a = b.decide(v, l);
            times.push(performance.now() - t0);
            return a;
          },
        };
      });
      const r = playGame({ config, board, cards, seed: `basic-${i}`, bots });
      expect(r.state.phase).toBe('GAME_OVER');
    }
    times.sort((a, b) => a - b);
    const p99 = times[Math.floor(times.length * 0.99)]!;
    // Giá trị lớn nhất có thể dính GC hoặc máy bận, nên tiêu chí dùng p99.
    console.info(
      `quyết định: ${times.length}, p99 ${p99.toFixed(3)} ms, max ${times[times.length - 1]!.toFixed(1)} ms`,
    );
    expect(p99).toBeLessThan(50);
  }, 120_000);

  it('bot random chơi hết ván', () => {
    for (let i = 0; i < 200; i++) {
      const bots = [0, 1, 2, 3].map((k) => randomBot(`r${i}-${k}`));
      expect(playGame({ config, board, cards, seed: `rand-${i}`, bots }).state.phase).toBe(
        'GAME_OVER',
      );
    }
  }, 60_000);
});
