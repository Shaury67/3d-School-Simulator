import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { initialSave, levelFromXp, loadSave, campaign, missions, rankForLevel, saveGame, xpToNextLevel, type SaveData } from '../src/game/progression';
import { resolveCollision } from '../src/game/world';

function memoryStorage(start?: string) {
  let value = start ?? null;
  return {
    getItem: () => value,
    setItem: (_key: string, next: string) => {
      value = next;
    },
  };
}

describe('progression and offline save data', () => {
  it('ships 60 distinctly named, numbered activities', () => {
    expect(missions).toHaveLength(60);
    expect(new Set(missions.map(({ id }) => id)).size).toBe(60);
    expect(new Set(missions.map(({ title }) => title)).size).toBe(60);
    expect(new Set(missions.map(({ category }) => category))).toEqual(
      new Set(['story', 'side', 'daily', 'rival', 'prank', 'competition', 'chase', 'secret']),
    );
    expect(campaign.every((mission, index) => index === 0 || mission.requiredLevel >= campaign[index - 1]!.requiredLevel)).toBe(true);
  });

  it('increases level requirements and caps the level at 100', () => {
    expect(xpToNextLevel(10)).toBeGreaterThan(xpToNextLevel(5));
    expect(levelFromXp(0)).toBe(1);
    expect(levelFromXp(xpToNextLevel(1))).toBe(2);
    expect(levelFromXp(Number.MAX_SAFE_INTEGER)).toBe(100);
    expect(levelFromXp(missions.reduce((total, mission) => total + mission.xp, 0))).toBe(100);
    expect(rankForLevel(75)).toBe('School Legend');
    expect(rankForLevel(100)).toBe('Ultimate Chaos King');
  });

  it('round-trips progression, settings, inventory, and location', () => {
    const storage = memoryStorage();
    const data: SaveData = {
      ...initialSave,
      completed: [1, 4],
      inventory: ['Hall pass'],
      location: { x: 8, z: 31 },
      settings: { ...initialSave.settings, sensitivity: 1.4, graphics: 'Medium' },
      xp: 180,
      coins: 75,
    };
    saveGame(data, storage);
    expect(loadSave(storage)).toEqual(data);
  });

  it('recovers safely from corrupt and out-of-range stored values', () => {
    expect(loadSave(memoryStorage('{broken')).location).toEqual(initialSave.location);
    const storage = memoryStorage(
      JSON.stringify({
        xp: -1,
        trouble: 99,
        outfit: 12,
        location: { x: 1000, z: -1000 },
        completed: [1, 1, 999, '2'],
        settings: { sensitivity: 8, graphics: 'invalid', music: -20 },
      }),
    );
    const loaded = loadSave(storage);
    expect(loaded.xp).toBe(0);
    expect(loaded.trouble).toBe(5);
    expect(loaded.outfit).toBe(4);
    expect(loaded.location).toEqual({ x: 58, z: -93 });
    expect(loaded.completed).toEqual([1]);
    expect(loaded.settings).toEqual({ ...initialSave.settings, sensitivity: 2, music: 0 });
  });
});

describe('campus collision', () => {
  it('pushes the student outside solid walls and clamps campus bounds', () => {
    const wall = [{ x: 0, z: 0, width: 4, depth: 1 }];
    const position = new THREE.Vector3(0, 0, 0);
    resolveCollision(position, wall);
    expect(Math.abs(position.z)).toBeGreaterThanOrEqual(1);

    const outside = new THREE.Vector3(100, 0, -100);
    resolveCollision(outside, []);
    expect(outside.x).toBe(58);
    expect(outside.z).toBe(-93);
  });
});
