// The original campaign keeps IDs 1–60. The Bell Club has its own chapter order.
export const upstairsY = 4.34;
export const rooms = ['Film Theatre', 'Costume Loft', 'Clock Workshop', 'Radio Booth', 'Trophy Gallery'] as const;
export const roomX = (room: number) => (room - 2) * 9.5;
export function upstairs(x: number, y: number, z: number) {
  return y > 2.8 && x >= -24.95 && x <= 24.95 && z <= -18.48 && z >= -34.45;
}
export type Episode = {
  id: number;
  title: string;
  brief: string;
  item: string;
  source: number;
  station: number;
  job: string;
  hide: number;
  twist: string;
  line: string;
  game: 'echo' | 'order' | 'pairs' | 'circuit' | 'deduce' | 'spell';
};
export const episodes: Episode[] = [
  {
    id: 61,
    title: 'The bell that barked',
    brief: 'The golden bell is gone. Find the tape in the trophy gallery and play it on the radio.',
    item: 'Security tape',
    source: 4,
    station: 3,
    job: 'Play the tape',
    hide: 3,
    twist: 'Woof! That bark was recorded on the night the bell went missing.',
    line: 'Mr Pike: Who put a puppy on my intercom? Check the film reel!',
    game: 'echo',
  },
  {
    id: 62,
    title: 'A shadow in the stalls',
    brief: 'Find the projector crank. Fix the film, then photograph the shadow on screen.',
    item: 'Projector crank',
    source: 2,
    station: 0,
    job: 'Splice the film',
    hide: 0,
    twist: 'A shadow with two enormous ears walks past the camera.',
    line: 'Mira: That’s our rabbit mascot! Let’s scare the truth out of Pike.',
    game: 'order',
  },
  {
    id: 63,
    title: 'The phantom coat',
    brief: 'Take the spare film sheet to the costume loft. Pair the props to make a decoy ghost.',
    item: 'White screen',
    source: 0,
    station: 1,
    job: 'Dress the decoy',
    hide: 1,
    twist: 'The ghost floats up. Pike nearly jumps out of his shoes.',
    line: 'Mr Pike: A ghost? Wait. Why does it have my eyebrows?',
    game: 'pairs',
  },
  {
    id: 64,
    title: 'Quack on the air',
    brief: 'Take the squeaky duck to the sound desk and connect all nine pads. Get out before the broadcast!',
    item: 'Toy duck',
    source: 1,
    station: 3,
    job: 'Patch the radio',
    hide: 4,
    twist: 'Every word of the quiet-hours announcement comes out as a quack.',
    line: 'Mr Pike: Quack?! The clock stopped at eight fifteen. Quack!',
    game: 'circuit',
  },
  {
    id: 65,
    title: 'The missing minute',
    brief: 'Get the repair log. Match the time in its clues to open the secret clock cabinet.',
    item: 'Repair log',
    source: 4,
    station: 2,
    job: 'Read the log',
    hide: 2,
    twist: 'Behind the clock sits the bell, wrapped in a rabbit costume.',
    line: 'Mr Pike: I only borrowed it to rehearse my surprise act!',
    game: 'deduce',
  },
  {
    id: 66,
    title: 'One last curtain call',
    brief: 'Carry the golden bell to the theatre. Unscramble the cue, then take cover for the show.',
    item: 'Golden bell',
    source: 2,
    station: 0,
    job: 'Cue the show',
    hide: 0,
    twist: 'The curtain opens. The mysterious rabbit takes a bow.',
    line: 'Mr Pike: All right, Bell Club. You win. Let the festival begin!',
    game: 'spell',
  },
];
export function episode(id?: number) {
  return episodes.find((e) => e.id === id);
}
export function unlocked(id: number, completed: number[]) {
  return !episode(id) || id === 61 || completed.includes(id - 1);
}
export const endings: Record<number, { verb: string; hint: string; z: number }> = {
  61: { verb: 'Listen', hint: 'Sneak beside the speaker, then listen', z: -32.55 },
  62: { verb: 'Photo', hint: 'Face the theatre screen and take a photo', z: -25.35 },
  63: { verb: 'Lure', hint: 'Throw a plane in the hall to lure Pike', z: -20.7 },
  64: { verb: 'Escape', hint: 'Reach the trophy gallery before the broadcast', z: -27 },
  65: { verb: 'Open', hint: 'Open the door beneath the clock', z: -32.55 },
  66: { verb: 'Hide', hint: 'Sneak behind the curtain and hide', z: -32.55 },
};
export function facingScreen(yaw: number) {
  return Math.cos(yaw) > 0.88;
}
export function storySteps(e: Episode) {
  const ending = endings[e.id]!;
  return [
    { x: roomX(e.source), z: -29, label: e.item, verb: 'Take' },
    { x: roomX(e.station), z: -29, label: e.job, verb: 'Set up' },
    {
      x: roomX(e.hide) + (e.id === 61 || e.id === 66 ? 1.3 : 0),
      z: ending.z,
      label: ending.hint,
      verb: ending.verb,
    },
  ];
}

// The hall monitor walks a fixed beat. Walls and classrooms break his line of sight.
export type Patrol = { x: number; direction: number; alert: number; distracted: number; grace: number };
export const newPatrol = (): Patrol => ({ x: -15, direction: 1, alert: 0, distracted: 0, grace: 2 });
export function patrolTick(
  guard: Patrol,
  dt: number,
  x: number,
  z: number,
  quiet: boolean,
  running: boolean,
  difficulty: number,
) {
  guard.grace = Math.max(0, guard.grace - dt);
  guard.distracted = Math.max(0, guard.distracted - dt);
  if (!guard.distracted) {
    guard.x += dt * (2.2 + difficulty * 0.16) * guard.direction;
    if (Math.abs(guard.x) >= 21) {
      guard.x = Math.sign(guard.x) * 21;
      guard.direction = -Math.sign(guard.x);
    }
  }
  const forward = (x - guard.x) * guard.direction;
  const across = Math.abs(z + 20.7);
  const inHall = z >= -22.65 && z <= -18.48;
  const seen = forward > 0 && forward < 8 && across < forward * 0.43 + 0.36;
  const heard = running && !quiet && Math.hypot(forward, across) < 5;
  const watching = inHall && !guard.grace && !guard.distracted && (seen || heard);
  guard.alert = Math.max(
    0,
    Math.min(1, guard.alert + dt * (watching ? (quiet ? 0.25 : running ? 1.15 : 0.72) : -0.66)),
  );
  return guard.alert >= 1;
}
