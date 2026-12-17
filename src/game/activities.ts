import { Vector3 } from 'three';
import { type Landmark, type Blocker } from './world';
import type { Mission } from './progression';

export type Stop = { at: Vector3; label: string; verb: string };
export type TaskType = 'prank_rig' | 'lockpick' | 'craft_task' | 'stealth_sneak' | 'shot' | 'race' | 'chase';
export type PrankFx = 'confetti' | 'bubbles' | 'stink' | 'paint' | 'sparks' | 'bell';
export type TaskMeta = {
  type: TaskType;
  prompt: string;
  hits: number;
  speed: number;
  fx: PrankFx;
  risk: boolean;
};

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
  47: stop(12, -10, 'School pennant'),
};

export const isShot = (id: number) => id === 6 || id === 39;
export const isRace = (id: number) => [18, 23, 31, 44].includes(id);

export function missionTaskType(m: Mission): TaskType {
  if (isShot(m.id)) return 'shot';
  if (isRace(m.id)) return 'race';
  if (m.kind === 'chase') return 'chase';
  if (m.kind === 'reach') return 'stealth_sneak';
  if (m.kind === 'prank') return 'prank_rig';
  if (m.kind === 'secret') return 'lockpick';
  return 'craft_task';
}

export function taskMeta(m: Mission): TaskMeta {
  const type = missionTaskType(m);
  if (type === 'prank_rig') {
    const fxMap: Record<number, PrankFx> = {
      4: 'paint',
      5: 'bubbles',
      10: 'sparks',
      12: 'confetti',
      14: 'paint',
      16: 'stink',
      20: 'confetti',
      21: 'confetti',
      25: 'stink',
      28: 'paint',
      29: 'stink',
      33: 'paint',
      34: 'bubbles',
      37: 'confetti',
      45: 'paint',
    };
    const promptMap: Record<number, string> = {
      4: 'REWRITE THE MENU!',
      5: 'POUR BUBBLE SOAP!',
      10: 'HACK THE MONITORS!',
      12: 'RIG CONFETTI TRAP!',
      14: 'DRAW MUSTACHE!',
      16: 'SWAP RUBBER CHALK!',
      20: 'CROWN THE GNOME!',
      21: 'LAUNCH PAPER STORM!',
      25: 'SWAP THE CLIPBOARD!',
      28: 'FAKE SNOW FORECAST!',
      29: 'PLANT WHOOPEE CUSHION!',
      33: 'SLAP MASCOT STICKER!',
      34: 'CRANK SPRINKLER VALVE!',
      37: 'LOAD STREAMER CANNON!',
      45: 'STICKER-BOMB BOARD!',
    };
    return {
      type,
      prompt: promptMap[m.id] ?? 'RIG THE PRANK!',
      hits: 3,
      speed: 3.35 + (m.id % 4) * 0.28,
      fx: fxMap[m.id] ?? 'confetti',
      risk: true,
    };
  }
  if (type === 'lockpick') {
    return {
      type,
      prompt: m.id === 2 ? 'CRACK LOCKER DIAL!' : m.id === 50 ? 'UNLOCK CHAOS VAULT!' : 'CRACK SECRET LOCK!',
      hits: 3,
      speed: 3.5 + (m.id % 3) * 0.35,
      fx: 'sparks',
      risk: m.id >= 20,
    };
  }
  if (type === 'craft_task') {
    const prompts: Record<number, string> = {
      1: 'HIGH-FIVE ON BEAT!',
      3: 'SLIP NOTEBOOK ON PILE!',
      7: 'CHARGE ROCKET KICK!',
      9: 'MIX FIZZING BEAKER!',
      11: 'RING EARLY RECESS!',
      13: 'STAMP HALL PASS!',
      17: 'STASH BOOKMARK!',
      22: 'STACK TRAY TOWER!',
      24: 'DUST THE ERASER!',
      26: 'JAM BIKE BELL SOLO!',
      32: 'PUMP UP THE CROWD!',
      35: 'TRIGGER FOAM VOLCANO!',
      36: 'HIT THE SYNTH BEATS!',
      40: 'TAG THE STAIR LANDING!',
      43: 'DELIVER LUNCHBOX!',
      47: 'HOIST THE PENNANT!',
      48: 'LAND THE PUNCHLINE!',
      49: 'SMASH DISMISSAL BELL!',
    };
    return {
      type,
      prompt: prompts[m.id] ?? 'COMPLETE THE TASK!',
      hits: m.id === 1 ? 2 : 3,
      speed: 3.0 + (m.id % 3) * 0.25,
      fx: m.id === 11 || m.id === 49 ? 'bell' : m.id === 35 ? 'bubbles' : 'confetti',
      risk: false,
    };
  }
  return {
    type,
    prompt: type === 'stealth_sneak' ? 'CROUCH & STAY HIDDEN!' : 'GO!',
    hits: 1,
    speed: 3.5,
    fx: 'confetti',
    risk: type === 'stealth_sneak',
  };
}

export function itinerary(m: Mission, places: Landmark[]): Stop[] {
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

export function aimValue(seconds: number) {
  return 0.5 - 0.5 * Math.cos(seconds * 4.1);
}
export const onTarget = (value: number, boost = false) => Math.abs(value - 0.5) <= (boost ? 0.24 : 0.16);

const width = 117,
  size = width * 155;
const index = (x: number, z: number) => (Math.round(z) + 57) * width + Math.round(x) + 58;
const fromIndex = (i: number) => new Vector3((i % width) - 58, 0.15, Math.floor(i / width) - 57);

export function campusGuide(blocks: Blocker[]) {
  const cells = new Uint8Array(size);
  for (const b of blocks) {
    if ((b.bottom ?? 0) > 2.4) continue;
    const left = Math.max(-58, Math.ceil(b.x - b.width / 2 - 0.49)),
      right = Math.min(58, Math.floor(b.x + b.width / 2 + 0.49));
    const back = Math.max(-57, Math.ceil(b.z - b.depth / 2 - 0.49)),
      front = Math.min(97, Math.floor(b.z + b.depth / 2 + 0.49));
    for (let z = back; z <= front; z++) for (let x = left; x <= right; x++) cells[index(x, z)] = 1;
  }
  const queue = new Int32Array(size),
    parent = new Int32Array(size);

  function visible(a: Vector3, b: Vector3) {
    const dx = b.x - a.x || 1e-8,
      dz = b.z - a.z || 1e-8;
    for (const wall of blocks) {
      if ((wall.bottom ?? 0) > 2.4) continue;
      const tx = (wall.x - a.x) / dx,
        tz = (wall.z - a.z) / dz;
      const rx = (wall.width / 2 + 0.428) / Math.abs(dx),
        rz = (wall.depth / 2 + 0.428) / Math.abs(dz);
      if (Math.max(0, tx - rx, tz - rz) < Math.min(1, tx + rx, tz + rz)) return false;
    }
    return true;
  }

  return function guide(a: Vector3, b: Vector3) {
    const onStairs = Math.abs(a.x - 20.65) < 1.85 && a.z <= -8.5 && a.z >= -18.55;
    if (b.y > 3) {
      if (onStairs) return new Vector3(20.65, 4.34, -19.3);
      if (a.y < 3) {
        if (Math.abs(a.x - 20.65) < 1.1 && a.z > -8.5 && a.z < -6.2) return new Vector3(20.65, 4.34, -19.3);
        b = new Vector3(20.65, 0.15, -7.5);
      }
    } else if (onStairs || a.y > 3) {
      if (!onStairs && a.z < -18.55 && Math.abs(a.x - 20.65) > 1.05) return new Vector3(20.65, 4.34, -19.4);
      return new Vector3(20.65, 0.15, -7);
    }
    if (visible(a, b)) return b;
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
      for (const step of [1, -1, width, -width]) {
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
      if (visible(a, p) || parent[closest] === start) return p;
      closest = parent[closest]!;
    }
    return b;
  };
}
