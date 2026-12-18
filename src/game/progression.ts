import { episodes, rooms } from './bell';
export type MissionKind = 'collect' | 'interact' | 'reach' | 'prank' | 'competition' | 'secret' | 'chase';
export type MissionCategory = 'story' | 'side' | 'daily' | 'rival' | 'prank' | 'competition' | 'chase' | 'secret';
export type Mission = {
  id: number;
  title: string;
  description: string;
  kind: MissionKind;
  category: MissionCategory;
  requiredLevel: number;
  target: string;
  xp: number;
  coins: number;
};

export const rankAtLevel: Record<number, string> = {
  1: 'New Student',
  5: 'Class Clown',
  10: 'Mischief Maker',
  20: 'School Troublemaker',
  30: 'Campus Rebel',
  40: 'Chaos Master',
  50: 'Campus Boss',
  75: 'School Legend',
  100: 'Ultimate Chaos King',
};

const missionSeeds: Array<[string, string, MissionKind, string]> = [
  ['First-day high-five', 'Greet your buddy and fire up the main entrance vibe.', 'interact', 'Main Entrance'],
  ['Crack your jammed locker', 'Use the star pick to line up the symbols on your locker.', 'secret', 'East Corridor'],
  ['Doodle notebook swap', 'Grab the dropped notebook and slip it onto the library desk.', 'collect', 'Library'],
  ['Cafeteria menu sabotage', 'Sneak in and rewrite the lunch board to FREE PIZZA DAY!', 'prank', 'Cafeteria'],
  ['Fountain bubble prank', 'Dump super-soap into the garden fountain for giant foam!', 'prank', 'Garden'],
  ['Three-point debut', 'Swipe straight up to sink a three-pointer.', 'competition', 'Basketball Court'],
  ['The rocket pass', 'Fetch the practice ball and boot a kick from center pitch.', 'collect', 'Football Ground'],
  ['Ninja in the stacks', 'Crouch-sneak through the library without alerting patrol.', 'reach', 'Library'],
  ['Volcano beaker mix', 'Measure a double dose of star fizz for the science fair.', 'interact', 'Science Lab'],
  ['Meme wallpaper hack', 'Hack the lab computer to put dancing frogs on every screen.', 'prank', 'Computer Lab'],
  ['Fake morning bell', 'Hit the assembly stage and ring a surprise early recess!', 'interact', 'Assembly Ground'],
  ['Desk confetti trap', 'Grab a popper and rig an empty desk with a confetti blast.', 'prank', 'Classroom'],
  ['Hall pass bluff', 'Nab the blank hall pass and stamp it at the principal desk.', 'collect', 'Principal Office'],
  ['Staff-room doodle ambush', 'Draw a giant cartoon mustache on the staff noticeboard.', 'prank', 'Staff Room'],
  ['West wing shortcut', 'Crack the hidden latch tucked inside the west passage.', 'secret', 'Secret Passage'],
  ['Squeaky chalk swap', 'Swap out real chalk for rubber squeaky chalk in class!', 'prank', 'Classroom'],
  ['Golden bookmark heist', 'Collect the rare bookmark and stash it at the library desk.', 'collect', 'Library'],
  ['Turbo pitch lap', 'Blaze through all 5 golden sprint gates on the football field.', 'competition', 'Football Ground'],
  ['The mystery lever', 'Crack the secret three-tumbler switch in the garden house.', 'secret', 'Secret Room'],
  ['Garden gnome makeover', 'Grab a tiny party hat and crown the garden gnome in style.', 'prank', 'Garden'],
  ['Bell tower paper rain', 'Climb the stairs and launch a paper-plane storm from above!', 'prank', 'Staircase'],
  ['Wobbly tray tower', 'Haul a lunch tray back and stack a mega cafeteria tower.', 'collect', 'Cafeteria'],
  ['Court sprint showdown', 'Weave through every court gate before the rival clock hits zero.', 'competition', 'Basketball Court'],
  ['Chalk dust puff', 'Grab the chalk box and dust the front board eraser with glitter.', 'collect', 'Classroom'],
  ['Clipboard switcheroo', 'Swap the hall monitor clipboard with hilarious comic doodles!', 'prank', 'East Corridor'],
  ['Bicycle bell symphony', 'Grab the lost bike bell and jam a tune at the parking lot.', 'collect', 'Parking Area'],
  ['Second-floor locker raid', 'Sneak upstairs and crack the secret upper-hall stash.', 'secret', 'Upper Corridor'],
  ['Weather board remix', 'Rewrite the entrance forecast board to SNOW DAY ALL WEEK!', 'prank', 'Main Entrance'],
  ['Whoopee cushion ambush', 'Grab the cushion and plant a squeaky trap on a front chair.', 'prank', 'Classroom'],
  ['Hallway tag escape', 'Dodge the red-cap prefect for 10 wild seconds of chase!', 'chase', 'East Corridor'],
  ['Book return sprint', 'Race the clock through 4 corridor gates to the library slot.', 'competition', 'Library'],
  ['Pep rally hype', 'Carry a pom-pom and fire up the assembly cheer meter.', 'collect', 'Assembly Ground'],
  ['Upper hall sticker tag', 'Climb upstairs and slap your cartoon mascot sticker on the wall.', 'prank', 'Upper Corridor'],
  ['Sprinkler valve mischief', 'Crank the garden valve to launch a rainbow water spray!', 'prank', 'Garden'],
  ['Rainbow foam experiment', 'Grab the lab coat and trigger a harmless neon foam volcano.', 'collect', 'Science Lab'],
  ['DJ keyboard jam', 'Tap out a 3-beat arcade synth riff in the computer lab.', 'interact', 'Computer Lab'],
  ['Party streamer cannon', 'Grab a streamer popper and rig the cafeteria lunch counter.', 'prank', 'Cafeteria'],
  ['Hidden timetable vault', 'Crack the secret timetable lock behind the west wing.', 'secret', 'Secret Passage'],
  ['Top-corner penalty', 'Flick the ball diagonally past the keeper into either corner.', 'competition', 'Football Ground'],
  ['Staircase sticker hunt', 'Grab the hidden upstairs sticker and tag the stair landing.', 'collect', 'Staircase'],
  ['Prefect rematch tag', 'Outrun and juke the prefect in an intense corridor rematch!', 'chase', 'East Corridor'],
  ['Ghost of the classroom', 'Crouch-sneak straight into class without getting spotted.', 'reach', 'Classroom'],
  ['Picnic lunchbox rescue', 'Track down the lost lunchbox and deliver it in the garden.', 'collect', 'Garden'],
  ['Parking-lot cone slalom', 'Weave cleanly through all 5 parking cones before time is up.', 'competition', 'Parking Area'],
  ['Noticeboard sticker bomb', 'Plaster the east corridor noticeboard with glowing smileys!', 'prank', 'East Corridor'],
  ['Secret book pull', 'Pull the right hidden book-lever inside the library stacks.', 'secret', 'Library'],
  ['Giant pennant hoist', 'Bring the school pennant and crank it high at assembly.', 'collect', 'Assembly Ground'],
  ['Teacher joke roast', 'Find the missing punchlines for the staff talent show.', 'interact', 'Staff Room'],
  ['The grand dismissal bell', 'Trigger the final dismissal buzzer at the main entrance!', 'interact', 'Main Entrance'],
  ['Ultimate chaos crown', 'Follow both campus clues and crack the Secret Room vault!', 'secret', 'Secret Room'],
];

export const missions: Mission[] = missionSeeds.map(([title, description, kind, target], index) => ({
  id: index + 1,
  title,
  description,
  kind,
  category: (['story', 'side', 'daily', 'rival', 'prank', 'competition', 'chase', 'secret', 'competition'] as const)[Math.min(8, Math.floor(index / 5))]!,
  requiredLevel: [1, 5, 10, 20, 30, 40, 50, 65, 80][Math.min(8, Math.floor(index / 5))]!,
  target,
  xp: 80 + index * 3,
  coins: 20 + (index % 4) * 10,
}));

// Keep old save IDs stable. North Wing electives unlock alongside the original story.
const electives: [string, string, MissionKind, string, number][] = [
  ['The upside-down art show', 'Find the matching prints in the Art Studio before opening night.', 'interact', 'Art Studio', 1],
  ['The missing solo', 'Echo the music club’s lost melody on the rainbow keys.', 'interact', 'Music Room', 1],
  ['Class 8B trick quiz', 'Outsmart the class quiz captain with two trick questions.', 'interact', 'Class 8B', 1],
  ['Dancing desk robots', 'Connect the lights to start a robot dance party.', 'prank', 'Robotics Lab', 3],
  ['Lost in orbit', 'Solve the planetarium clues to bring our mascot home.', 'interact', 'Planetarium', 5],
  ['Paint the moon', 'Collect glow paint from the studio and mix a new moon colour.', 'collect', 'Planetarium', 8],
  ['The phantom announcement', 'Rearrange the letters to announce an extra break in class.', 'prank', 'Class 8B', 12],
  ['Backstage mystery', 'Find the music club keycard and unlock the gig poster cabinet.', 'secret', 'Music Room', 16],
  ['Robot spelling bee', 'Reboot the class bot by unscrambling its favourite word.', 'interact', 'Robotics Lab', 20],
  ['Operation rainbow', 'Collect the prism and light up the North Wing fountain.', 'prank', 'Festival Court', 25],
];
for (const [index, [title, description, kind, target, requiredLevel]] of electives.entries()) {
  missions.push({
    id: 51 + index,
    title,
    description,
    kind,
    target,
    requiredLevel,
    category: kind === 'prank' ? 'prank' : 'side',
    xp: 100 + index * 5,
    coins: 35 + index * 5,
  });
}
for (const e of episodes)
  missions.push({
    id: e.id,
    title: e.title,
    description: e.brief,
    target: rooms[e.station]!,
    kind: e.id === 63 || e.id === 64 ? 'prank' : 'interact',
    category: 'story',
    requiredLevel: 1,
    xp: 140 + (e.id - 61) * 15,
    coins: 60 + (e.id - 61) * 5,
  });
export const campaign = [...missions].sort((a, b) => a.requiredLevel - b.requiredLevel || a.id - b.id);

export function xpToNextLevel(level: number): number {
  return Math.round(50 + (Math.max(1, level) - 1) * 0.45);
}

export function levelFromXp(totalXp: number): number {
  let level = 1;
  let remaining = Math.max(0, totalXp);
  while (level < 100) {
    const requirement = xpToNextLevel(level);
    if (remaining < requirement) break;
    remaining -= requirement;
    level++;
  }
  return level;
}

export function rankForLevel(level: number): string {
  return (
    Object.entries(rankAtLevel)
      .map(([required, rank]) => [Number(required), rank] as const)
      .filter(([required]) => required <= level)
      .at(-1)?.[1] ?? rankAtLevel[1]!
  );
}

export type SaveData = {
  xp: number;
  coins: number;
  gear: number[];
  tokens: number[];
  pinned: number;
  stage: number;
  introSeen: boolean;
  upper: boolean;
  completed: number[];
  inventory: string[];
  trouble: number;
  playerName: string;
  outfit: number;
  location: { x: number; z: number };
  settings: {
    sensitivity: number;
    graphics: string;
    music: number;
    effects: number;
    controlScale: number;
    joystickOffsetX: number;
    buttonsOffsetX: number;
    controlsOffsetY: number;
  };
};

export const initialSave: SaveData = {
  xp: 0,
  pinned: 1,
  stage: 0,
  introSeen: false,
  gear: [],
  tokens: [],
  upper: false,
  coins: 40,
  completed: [],
  inventory: [],
  trouble: 0,
  playerName: 'Rookie',
  outfit: 0,
  location: { x: 0, z: 4 },
  settings: {
    sensitivity: 1,
    graphics: 'Medium',
    music: 45,
    effects: 70,
    controlScale: 1,
    joystickOffsetX: 0,
    buttonsOffsetX: 0,
    controlsOffsetY: 0,
  },
};

function freshSave(): SaveData {
  return {
    ...initialSave,
    gear: [],
    tokens: [],
    completed: [],
    inventory: [],
    location: { ...initialSave.location },
    settings: { ...initialSave.settings },
  };
}

function boundedNumber(value: unknown, fallback: number, min: number, max: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
}

export function loadSave(storage: Pick<Storage, 'getItem'> = localStorage): SaveData {
  try {
    const value = storage.getItem('school-simulator-save');
    if (!value) return freshSave();
    const parsed: unknown = JSON.parse(value);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return freshSave();
    const data = parsed as Record<string, unknown>;
    const location = data.location && typeof data.location === 'object' ? (data.location as Record<string, unknown>) : {};
    const settings = data.settings && typeof data.settings === 'object' ? (data.settings as Record<string, unknown>) : {};
    const graphics = ['Low', 'Medium', 'High', 'Ultra'].includes(String(settings.graphics)) ? String(settings.graphics) : initialSave.settings.graphics;
    return {
      ...freshSave(),
      gear: gear.map((_, i) => i).filter((i) => Array.isArray(data.gear) && data.gear.includes(i)),
      tokens: Array.isArray(data.tokens) ? [...new Set(data.tokens.filter((v): v is number => Number.isInteger(v) && v >= 0 && v < 12))] : [],
      pinned: Math.floor(boundedNumber(data.pinned, 1, 1, missions.length)),
      stage: Math.floor(boundedNumber(data.stage, 0, 0, 2)),
      introSeen: data.introSeen === true,
      upper: data.upper === true,
      xp: boundedNumber(data.xp, 0, 0, Number.MAX_SAFE_INTEGER),
      coins: boundedNumber(data.coins, initialSave.coins, 0, Number.MAX_SAFE_INTEGER),
      trouble: Math.ceil(boundedNumber(data.trouble, 0, 0, 5)),
      playerName: typeof data.playerName === 'string' ? data.playerName.slice(0, 18) : initialSave.playerName,
      outfit: Math.floor(boundedNumber(data.outfit, 0, 0, 4)),
      location: {
        x: boundedNumber(location.x, initialSave.location.x, -58, 58),
        z: boundedNumber(location.z, initialSave.location.z, -93, 97),
      },
      completed: Array.isArray(data.completed)
        ? [...new Set(data.completed.filter((id): id is number => Number.isInteger(id) && Number(id) >= 1 && Number(id) <= missions.length))]
        : [],
      inventory: Array.isArray(data.inventory) ? data.inventory.filter((item): item is string => typeof item === 'string').slice(0, missions.length) : [],
      settings: {
        sensitivity: boundedNumber(settings.sensitivity, initialSave.settings.sensitivity, 0.5, 2),
        graphics,
        music: boundedNumber(settings.music, initialSave.settings.music, 0, 100),
        effects: boundedNumber(settings.effects, initialSave.settings.effects, 0, 100),
        controlScale: boundedNumber(settings.controlScale, initialSave.settings.controlScale, 0.8, 1.25),
        joystickOffsetX: boundedNumber(settings.joystickOffsetX, initialSave.settings.joystickOffsetX, -40, 40),
        buttonsOffsetX: boundedNumber(settings.buttonsOffsetX, initialSave.settings.buttonsOffsetX, -40, 40),
        controlsOffsetY: boundedNumber(settings.controlsOffsetY, initialSave.settings.controlsOffsetY, -30, 30),
      },
    };
  } catch {
    return freshSave();
  }
}

export function saveGame(data: SaveData, storage: Pick<Storage, 'setItem'> = localStorage): void {
  storage.setItem('school-simulator-save', JSON.stringify(data));
}

export const gear = [
  { name: 'Track shoes', cost: 85, effect: 'Sprint 15% faster' },
  { name: 'Relay badge', cost: 140, effect: 'Use 30% less sprint stamina' },
  { name: 'Lucky wristband', cost: 180, effect: 'More forgiving sports shots & shorter echo patterns' },
  { name: 'Whoopee launcher', cost: 120, effect: 'Shorter prank patterns & bonus prank coins' },
  { name: 'Sneaky sneakers', cost: 160, effect: 'Faster crouch-walk & slower prefect detection' },
  { name: 'Turbo skateboard', cost: 220, effect: 'Ride a 3D skateboard in free roam (R / Skate)' },
] as const;

export function buyGear(data: SaveData, index: number) {
  const item = gear[index];
  if (!item || data.gear.includes(index) || data.coins < item.cost) return false;
  data.coins -= item.cost;
  data.gear.push(index);
  return true;
}
