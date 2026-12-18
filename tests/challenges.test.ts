import { expect, describe, it } from 'vitest';
import { activity, questions, powered, rotate, circuits } from '../src/game/challenges';
import { missions, campaign, loadSave, levelFromXp } from '../src/game/progression';
import { FrameBudget, pixelRatio } from '../src/game/graphics';

describe('school activities', () => {
  it('keeps original IDs stable and unlocks the electives without a progression gap', () => {
    expect(missions.every((m, i) => m.id === i + 1)).toBe(true);
    expect(missions[49]!.target).toBe('Secret Room');
    expect(campaign.filter((m) => m.id > 50 && m.id <= 60 && m.requiredLevel === 1)).toHaveLength(3);
    let xp = 0;
    for (const m of campaign) {
      expect(levelFromXp(xp)).toBeGreaterThanOrEqual(m.requiredLevel);
      xp += m.xp;
    }
  });
  it('has distinct quizzes with plausible alternative answers and retry hints', () => {
    expect(new Set(missions.map(activity)).size).toBe(13);
    for (const m of missions.filter((m) => activity(m) === 'quiz')) {
      const cards = questions[m.id]!;
      expect(cards.length, m.title).toBeGreaterThanOrEqual(3);
      expect(new Set(cards.map((q) => q[0])).size).toBe(cards.length);
      for (const q of cards) {
        expect(new Set(q.slice(1, 4)).size).toBe(3);
        expect(q[4].length).toBeGreaterThan(5);
      }
    }
  });
  it('can restore every circuit and cannot jump across row boundaries', () => {
    for (const puzzle of circuits) {
      expect(powered(puzzle).size).toBe(9);
      expect(puzzle.map((n) => rotate(rotate(rotate(rotate(n)))))).toEqual(puzzle);
    }
    expect([...powered([2, 10, 10, 8, 0, 0, 0, 0, 0])]).toEqual([0, 1, 2]);
  });
  it('restores pickup steps, old saves and the northern map edge', () => {
    const restore = (value: object) => loadSave({ getItem: () => JSON.stringify(value) });
    expect(restore({ pinned: 50 }).stage).toBe(0);
    expect(restore({ stage: 1, pinned: 56, location: { x: 12, z: -81 } })).toMatchObject({
      stage: 1,
      pinned: 56,
      location: { x: 12, z: -81 },
    });
    expect(restore({ stage: -7 }).stage).toBe(0);
  });
});
describe('mobile graphics', () => {
  it('raises resolution with the slider and caps large surfaces', () => {
    const ratios = [0, 1, 2, 3].map((q) => pixelRatio(854, 393, 3, q));
    expect(ratios).toEqual([1, 1.65, 2.25, 3]);
    expect(pixelRatio(1920, 1080, 3, 3) ** 2 * 1920 * 1080).toBeLessThanOrEqual(3500001);
    expect(pixelRatio(640, 320, 1, 3)).toBe(1);
  });
  it('ignores suspension, scales back under load and recovers gradually', () => {
    const budget = new FrameBudget();
    expect(budget.sample(10)).toBe(false);
    expect(budget.scale).toBe(1);
    for (let i = 0; i < 240; i++) budget.sample(0.05);
    expect(budget.scale).toBe(0.64);
    for (let i = 0; i < 180; i++) budget.sample(0.016);
    expect(budget.scale).toBe(0.64);
    for (let i = 0; i < 3300; i++) budget.sample(0.016);
    expect(budget.scale).toBe(1);
  });
});
