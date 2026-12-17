import { describe, it, expect } from 'vitest';
import { Vector3 } from 'three';
import { campaign, missions, levelFromXp, loadSave, buyGear } from '../src/game/progression';
import { flick, campusGuide, isRace, itinerary } from '../src/game/activities';
import { createSchoolWorld, floorHeight, resolveCollision, clearance } from '../src/game/world';

const { blockers, landmarks } = createSchoolWorld();
const guide = campusGuide(blockers);
describe('campus gameplay', () => {
  it('allows the campaign to be played in order without farming XP', () => {
    let xp = 0;
    for (const m of missions) {
      expect(levelFromXp(xp), m.title).toBeGreaterThanOrEqual(m.requiredLevel);
      xp += m.xp;
    }
  });
  it('connects every activity to a unique landmark and puts stages outside solid objects', () => {
    for (const m of missions) {
      expect(landmarks.filter((l) => l.name === m.target)).toHaveLength(1);
      const steps = itinerary(m, landmarks);
      if (m.kind === 'collect' || isRace(m.id)) expect(steps.length).toBeGreaterThan(1);
      for (const stop of steps) {
        const pos = stop.at.clone();
        resolveCollision(pos, blockers, 0.43);
        expect(pos.distanceTo(stop.at), m.title + ' ' + stop.label).toBeLessThan(0.1);
      }
    }
  });
  it('can walk through the east opening and reach the upper landing', () => {
    const p = new Vector3(20.65, 0.15, -8);
    for (let n = 0; n < 65; n++) {
      p.z -= 0.2;
      resolveCollision(p, blockers, 0.43);
      p.y = floorHeight(p);
    }
    expect(p.z).toBeCloseTo(-21);
    expect(p.y).toBeCloseTo(4.34);
  });
  it('can follow directions from spawn to every destination with collisions enabled', () => {
    const failures: string[] = [];
    for (const place of landmarks) {
      const p = new Vector3(0, 0.15, 4);
      for (let i = 0; i < 300 && p.distanceTo(place.position) > 1.6; i++) {
        const d = guide(p, place.position).clone().sub(p);
        d.y = 0;
        for (let k = 0; k < 4; k++) {
          p.addScaledVector(d.normalize(), 0.19);
          resolveCollision(p, blockers, 0.43);
          p.y = floorHeight(p);
        }
      }
      if (p.distanceTo(place.position) > 1.6)
        failures.push(place.name + ' ' + p.toArray().map((n) => n.toFixed(1)));
    }
    expect(failures).toEqual([]);
  });
  it('guides the player between consecutive mission stages', () => {
    const failures: string[] = [];
    const p = new Vector3(0, 0.15, 4);
    for (const mission of campaign)
      for (const stop of itinerary(mission, landmarks)) {
        for (let i = 0; i < 220 && p.distanceTo(stop.at) > 1.5; i++) {
          const d = guide(p, stop.at).clone().sub(p);
          d.y = 0;
          for (let k = 0; k < 4; k++) {
            p.addScaledVector(d.normalize(), 0.19);
            resolveCollision(p, blockers, 0.43);
            p.y = floorHeight(p);
          }
        }
        if (p.distanceTo(stop.at) > 1.5) {
          failures.push(mission.id + ' ' + stop.label + ' ' + p.toArray().map((n) => n.toFixed(1)));
          p.copy(stop.at);
        }
      }
    expect(failures).toEqual([]);
  });
  it('shortens the camera boom when backing into a wall', () => {
    expect(clearance(new Vector3(10, 2, -14), new Vector3(0, 0, -1), 6.5, blockers)).toBeLessThan(1.5);
  });
  it('scores the direction and strength of a swipe independent of resolution', () => {
    expect(flick(0, 100, 400, true).scored).toBe(true);
    expect(flick(0, 40, 400, true).scored).toBe(false);
    expect(flick(50, 100, 400, true).scored).toBe(false);
    expect(flick(50, 100, 400, false).scored).toBe(true);
    expect(flick(-100, 200, 800, false).scored).toBe(true);
    expect(flick(0, 100, 400, false).scored).toBe(false);
    expect(flick(25, 100, 400, true, true).scored).toBe(true);
  });
});
it('charges once for an affordable upgrade and loads previously owned gear', () => {
  const state = loadSave({ getItem: () => JSON.stringify({ coins: 100, gear: [1, 1, 7], tokens: [3, 3, -1] }) });
  expect(state.gear).toEqual([1]);
  expect(state.tokens).toEqual([3]);
  expect(buyGear(state, 2)).toBe(false);
  expect(buyGear(state, 0)).toBe(true);
  expect(buyGear(state, 0)).toBe(false);
  expect(state.coins).toBe(15);
});
