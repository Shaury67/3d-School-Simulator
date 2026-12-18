import { episode, storySteps, upstairs, upstairsY } from './bell';
import { Vector3 } from 'three';
import { type Landmark, type Blocker } from './world';
import type { Mission } from './progression';

export type Stop = { at: Vector3; label: string; verb: string };
export type PrankFx = 'confetti' | 'bubbles' | 'stink' | 'paint' | 'sparks' | 'bell';
const stop = (x: number, z: number, label: string, verb = 'Pick up', y = 0.15): Stop => ({
  at: new Vector3(x, y, z),
  label,
  verb,
});

const pickups: Record<number, Stop> = {
  3: stop(-4, -18, 'Dropped notebook'),
  5: stop(-2.5, 21, 'Super bubble soap'),
  7: stop(9, 71, 'Practice ball'),
  12: stop(-13, -19, 'Confetti popper'),
  13: stop(13, -11, 'Blank hall pass'),
  17: stop(-10.8, -30, 'Golden bookmark'),
  20: stop(-3.5, 31, 'Tiny party hat'),
  22: stop(-23, -10, 'Lunch tray'),
  24: stop(-12, -19, 'Glitter chalk box'),
  26: stop(-16, 27, 'Bicycle bell'),
  29: stop(-4.5, -18, 'Whoopee cushion'),
  32: stop(18, 8, 'Pom-pom'),
  35: stop(9.5, -30, 'Lab coat'),
  37: stop(-24, -12, 'Streamer cannon'),
  40: stop(20.6, -19.6, 'Stair sticker', 'Pick up', 4.34),
  43: stop(2, 28, 'Lunchbox'),
  56: stop(-24, -65, 'Glow paint'),
  58: stop(0, -68, 'Backstage keycard'),
  60: stop(12, -65, 'Rainbow prism'),
  47: stop(12, -10, 'School pennant'),
};

export const isShot = (id: number) => id === 6 || id === 39;
export const isRace = (id: number) => [18, 23, 31, 44].includes(id);

export function effect(m: Mission): PrankFx {
  if (m.kind === 'secret' || [10, 54, 55, 59].includes(m.id)) return 'sparks';
  if ([5, 9, 34, 35, 56, 60].includes(m.id)) return 'bubbles';
  if ([4, 14, 28, 33, 45, 51].includes(m.id)) return 'paint';
  if ([16, 25, 29].includes(m.id)) return 'stink';
  if ([11, 26, 36, 49, 52].includes(m.id)) return 'bell';
  return 'confetti';
}

export function itinerary(m: Mission, places: Landmark[]): Stop[] {
  const story = episode(m.id);
  if (story) return storySteps(story).map((step) => stop(step.x, step.z, step.label, step.verb, upstairsY));
  const base = places.find((p) => p.name === m.target)!;
  const verb =
    m.kind === 'chase'
      ? 'Start tag'
      : isRace(m.id)
        ? 'Race'
        : isShot(m.id)
          ? 'Aim'
          : m.kind === 'prank'
            ? 'Prank'
            : m.kind === 'secret'
              ? 'Crack'
              : m.kind === 'collect'
                ? 'Finish'
                : m.id === 1
                  ? 'High-5'
                  : 'Do Task';
  const goal = { at: base.position, label: base.name, verb };
  if (pickups[m.id]) return [pickups[m.id]!, goal];
  if (m.id === 50) return [stop(0, 37, 'Garden clue', 'Inspect'), stop(-19, -25, 'Class clue', 'Inspect'), goal];
  const races: Record<number, number[][]> = {
    18: [
      [-14, 62],
      [14, 62],
      [14, 82],
      [-14, 82],
      [0, 72],
    ],
    23: [
      [-27, 8],
      [-25, 0],
      [-19, 8],
      [-26, 10],
      [-34, 8],
    ],
    31: [
      [0, -19],
      [0, -9],
      [-4, -18],
      [-9.5, -25],
    ],
    44: [
      [-10, 28],
      [-5, 26],
      [1, 28],
      [6, 26],
      [12, 28],
    ],
  };
  if (isRace(m.id))
    return [
      goal,
      ...races[m.id]!.map(([x, z], i) => stop(x!, z!, 'Gate ' + (i + 1) + ' / ' + races[m.id]!.length, 'Run')),
    ];
  return [goal];
}

// Screen-space swipes, independent of physical pixel density.
export function flick(dx: number, up: number, height: number, hoop: boolean, boost = false) {
  const slope = dx / Math.max(1, up);
  const power = up / Math.max(1, height);
  const enough = power >= (boost ? 0.12 : 0.16);
  const error = hoop ? Math.abs(slope) : Math.abs(Math.abs(slope) - 0.52);
  return {
    scored: enough && error <= (hoop ? 0.2 : 0.26) + (boost ? 0.09 : 0),
    slope: Math.max(-1, Math.min(1, slope)),
    enough,
  };
}

const width = 117,
  size = width * 191;
const index = (x: number, z: number) => (Math.round(z) + 93) * width + Math.round(x) + 58;
const fromIndex = (i: number) => new Vector3((i % width) - 58, 0.15, Math.floor(i / width) - 93);

export function campusGuide(blocks: Blocker[]) {
  const steps = [1, -1, width, -width];
  const ground = blocks.filter((b) => (b.bottom ?? 0) <= 2.4);
  const upperWalls = blocks.filter((b) => (b.top ?? 6) > upstairsY + 0.1 && (b.bottom ?? 0) < upstairsY + 2.23);
  function bake(walls: Blocker[]) {
    const cells = new Uint8Array(size);
    for (const b of walls) {
      const left = Math.max(-58, Math.ceil(b.x - b.width / 2 - 0.49)),
        right = Math.min(58, Math.floor(b.x + b.width / 2 + 0.49));
      const back = Math.max(-93, Math.ceil(b.z - b.depth / 2 - 0.49)),
        front = Math.min(97, Math.floor(b.z + b.depth / 2 + 0.49));
      for (let z = back; z <= front; z++) for (let x = left; x <= right; x++) cells[index(x, z)] = 1;
    }
    return cells;
  }
  const groundCells = bake(ground),
    upperCells = bake(upperWalls);
  const queue = new Int32Array(size),
    parent = new Int32Array(size);

  function visible(a: Vector3, b: Vector3, walls: Blocker[]) {
    const dx = b.x - a.x || 1e-8,
      dz = b.z - a.z || 1e-8;
    for (const wall of walls) {
      const tx = (wall.x - a.x) / dx,
        tz = (wall.z - a.z) / dz;
      const rx = (wall.width / 2 + 0.435) / Math.abs(dx),
        rz = (wall.depth / 2 + 0.435) / Math.abs(dz);
      if (Math.max(0, tx - rx, tz - rz) < Math.min(1, tx + rx, tz + rz)) return false;
    }
    return true;
  }

  return function guide(a: Vector3, b: Vector3) {
    const onStairs = Math.abs(a.x - 20.65) < 1.85 && a.z <= -8.5 && a.z >= -18.55;
    const upper = upstairs(a.x, a.y, a.z);
    const goingUp = upstairs(b.x, b.y, b.z);
    if (onStairs) return goingUp ? new Vector3(20.65, upstairsY, -20.2) : new Vector3(20.65, 0.15, -7);
    if (goingUp && !upper) {
      if (Math.abs(a.x - 20.65) < 1.15 && a.z > -8.5 && a.z < -6.2) return new Vector3(20.65, upstairsY, -20.2);
      b = new Vector3(20.65, 0.15, -7.5);
    } else if (!goingUp && upper) {
      if (Math.abs(a.x - 20.65) < 1.05 && a.z > -21.2) return new Vector3(20.65, 0.15, -7);
      b = new Vector3(20.65, upstairsY, -20);
    }
    const walls = upper ? upperWalls : ground;
    const cells = upper ? upperCells : groundCells;
    if (visible(a, b, walls)) return b;
    const start = index(a.x, a.z),
      end = index(b.x, b.z);
    parent.fill(-1);
    parent[start] = start;
    queue[0] = start;
    let count = 1,
      closest = start,
      best = Infinity;
    for (let n = 0; n < count; n++) {
      const here = queue[n]!;
      const dist =
        ((here % width) - (end % width)) ** 2 + (Math.floor(here / width) - Math.floor(end / width)) ** 2;
      if (dist < best) {
        best = dist;
        closest = here;
      }
      if (here === end) break;
      for (const step of steps) {
        const next = here + step;
        if (
          next < 0 ||
          next >= size ||
          cells[next] ||
          parent[next] !== -1 ||
          Math.abs((next % width) - (here % width)) > 1
        )
          continue;
        parent[next] = here;
        queue[count++] = next;
      }
    }
    while (closest !== start) {
      const p = fromIndex(closest);
      if (upper) p.y = upstairsY;
      if (visible(a, p, walls) || parent[closest] === start) return p;
      closest = parent[closest]!;
    }
    return b;
  };
}
