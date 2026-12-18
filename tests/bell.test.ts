import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { episodes, unlocked, patrolTick, newPatrol, upstairs, rooms, facingScreen } from '../src/game/bell';
import { loadSave, missions } from '../src/game/progression';
import { createSchoolWorld, floorHeight, resolveCollision } from '../src/game/world';
import { itinerary, campusGuide } from '../src/game/activities';
import { opening, setupShot, revealShots } from '../src/game/cinema';
import { activity } from '../src/game/challenges';

describe('The Missing Bell', () => {
  it('unlocks each chapter from its predecessor and gives each a different puzzle', () => {
    const done: number[] = [];
    for (const e of episodes) {
      expect(unlocked(e.id, done)).toBe(true);
      if (e.id < 66) expect(unlocked(e.id + 1, done)).toBe(false);
      done.push(e.id);
    }
    expect(new Set(episodes.map((e) => activity(missions[e.id - 1]!))).size).toBe(6);
  });
  it('provides real camera moves and readable story beats', () => {
    expect(opening.length).toBe(4);
    for (const shot of [...opening, ...episodes.flatMap((e) => [...setupShot(e), ...revealShots(e)])]) {
      expect(shot.from).not.toEqual(shot.to);
      expect(shot.seconds).toBeGreaterThan(3);
      if (shot.room !== undefined) expect(rooms[shot.room]).toBeTruthy();
    }
  });
  it('resumes the stage and upper floor independently of old save data', () => {
    const restore = (v: object) => loadSave({ getItem: () => JSON.stringify(v) });
    expect(restore({ completed: [2] }).introSeen).toBe(false);
    const state = { pinned: 64, stage: 2, upper: true, introSeen: true, location: { x: -19, z: -27 } };
    expect(restore(state)).toMatchObject(state);
    expect(upstairs(-19, floorHeight(new Vector3(-19, 4.34, -27)), -27)).toBe(true);
    expect(upstairs(-19, floorHeight(new Vector3(-19, 0.15, -27)), -27)).toBe(false);
  });
  it('breaks line of sight inside rooms and allows a paper plane to distract Pike', () => {
    const p = newPatrol();
    p.grace = 0;
    for (let i = 0; i < 10; i++) patrolTick(p, 0.1, p.x + 3, -20.7, false, false, 1);
    expect(p.alert).toBeGreaterThan(0.5);
    const quiet = newPatrol();
    quiet.grace = 0;
    for (let i = 0; i < 10; i++) patrolTick(quiet, 0.1, quiet.x + 3, -20.7, true, false, 1);
    expect(quiet.alert).toBeLessThan(p.alert);
    patrolTick(p, 0.1, p.x + 4, -25, false, true, 1);
    expect(p.alert).toBeLessThan(0.72);
    p.distracted = 2;
    const x = p.x;
    for (let i = 0; i < 12; i++) patrolTick(p, 0.1, p.x + 3, -20.7, false, true, 1);
    expect(p.x).toBe(x);
    expect(p.alert).toBe(0);
    p.distracted = 0;
    for (let i = 0; i < 12; i++) patrolTick(p, 0.1, p.x + 3, -20.7, false, true, 1);
    expect(p.alert).toBe(1);
  });
  it('accepts a photo only when the player faces the screen', () => {
    expect(facingScreen(2 * Math.PI)).toBe(true);
    expect(facingScreen(Math.PI / 2)).toBe(false);
  });
  it('can descend to the lobby from every upstairs room without falling through a wall', () => {
    const w = createSchoolWorld(),
      guide = campusGuide(w.blockers);
    const end = new Vector3(0, 0.15, 4);
    for (const name of rooms) {
      const p = w.landmarks.find((l) => l.name === name)!.position.clone();
      for (let n = 0; n < 170 && p.distanceTo(end) > 1.5; n++) {
        const direction = guide(p, end).clone().sub(p);
        direction.y = 0;
        for (let k = 0; k < 4; k++) {
          const y = p.y;
          p.addScaledVector(direction.normalize(), 0.19);
          resolveCollision(p, w.blockers, 0.43);
          p.y = floorHeight(p);
          expect(Math.abs(p.y - y)).toBeLessThan(0.22);
        }
      }
      expect(p.distanceTo(end), name).toBeLessThan(1.5);
    }
    for (const e of episodes) {
      const steps = itinerary(missions[e.id - 1]!, w.landmarks);
      expect(steps).toHaveLength(3);
      for (const step of steps) expect(floorHeight(step.at)).toBeCloseTo(step.at.y);
    }
  });
});
