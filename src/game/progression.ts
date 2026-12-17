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
  ['New kid on campus', 'Meet the friendly faces around the main entrance.', 'interact', 'Main Entrance'],
  ['Find your locker', 'Explore the corridor and inspect the bright blue locker.', 'interact', 'East Corridor'],
  ['Fresh start', 'Pick up a dropped notebook and return it to the library desk.', 'collect', 'Library'],
  ['Cafeteria recon', 'Check out the lunch menu before the next bell.', 'interact', 'Cafeteria'],
  ['Garden break', 'Take a breather among the school garden flowerbeds.', 'reach', 'Garden'],
  ['Three-point debut', 'Show off your shooting form at the basketball court.', 'competition', 'Basketball Court'],
  ['The long pass', 'Visit the football pitch and find the practice ball.', 'collect', 'Football Ground'],
  ['Quiet as a mouse', 'Sneak through the library while crouching.', 'reach', 'Library'],
  ['Science fair helper', 'Tidy up the harmless fizzing beakers in science class.', 'interact', 'Science Lab'],
  ['Computer club', 'Find the open workstation in the computer lab.', 'interact', 'Computer Lab'],
  ['Assembly attendance', 'Make it to the assembly ground before the bell.', 'reach', 'Assembly Ground'],
  ['A little desk confetti', 'Set off a silly paper confetti popper in an empty classroom.', 'prank', 'Classroom'],
  ['Principal, briefly', 'Deliver a lost hall pass to the principal’s office.', 'interact', 'Principal Office'],
  ['Staff-room surprise', 'Leave a cheerful doodle on the staff noticeboard.', 'prank', 'Staff Room'],
  ['Shortcut scout', 'Discover the tucked-away passage by the west wing.', 'secret', 'Secret Passage'],
  ['Perfect attendance', 'Visit the classroom after the morning bell.', 'reach', 'Classroom'],
  ['Bookworm bonus', 'Collect the colorful bookmark hidden by the shelves.', 'collect', 'Library'],
  ['Warm-up lap', 'Run a loop around the football field.', 'competition', 'Football Ground'],
  ['Not-so-secret switch', 'Find the switch inside the garden house.', 'secret', 'Secret Room'],
  ['Garden gnome caper', 'Give the garden gnome a tiny hat.', 'prank', 'Garden'],
  ['Bell tower view', 'Climb to the upper landing and enjoy the view.', 'reach', 'Staircase'],
  ['Lunch line legend', 'Bring a tray back to the cafeteria counter.', 'collect', 'Cafeteria'],
  ['Friendly rivalry', 'Challenge a student to a quick race on the court.', 'competition', 'Basketball Court'],
  ['The missing chalk', 'Return a chalk box to the nearest classroom.', 'collect', 'Classroom'],
  ['Hall monitor helper', 'Help the prefect find their clipboard.', 'interact', 'East Corridor'],
  ['Parking patrol', 'Find the lost bicycle bell by the parking area.', 'collect', 'Parking Area'],
  ['After-hours explorer', 'Investigate the empty second-floor corridor.', 'secret', 'Upper Corridor'],
  ['Meteorology club', 'Check the weather board outside the main hall.', 'interact', 'Main Entrance'],
  ['Prankster etiquette', 'Leave a springy squeaky cushion on an empty chair.', 'prank', 'Classroom'],
  ['A very small chase', 'Stay just out of reach during a playful prefect tag game.', 'chase', 'East Corridor'],
  ['Book return sprint', 'Race a friend to the library return slot.', 'competition', 'Library'],
  ['Pep rally props', 'Carry a pom-pom to the assembly platform.', 'collect', 'Assembly Ground'],
  ['Mural admirer', 'Visit the colorful student mural in the upper hall.', 'reach', 'Upper Corridor'],
  ['Watering rota', 'Check the garden watering can.', 'interact', 'Garden'],
  ['Lab coat lost-and-found', 'Find the spare lab coat on a science-room hook.', 'collect', 'Science Lab'],
  ['Keyboard maestro', 'Tap out a tune on the computer lab test keyboard.', 'interact', 'Computer Lab'],
  ['Class clown encore', 'Trigger a harmless spring-loaded party streamer.', 'prank', 'Cafeteria'],
  ['The hidden timetable', 'Discover the secret timetable behind the library map.', 'secret', 'Secret Passage'],
  ['Penalty practice', 'Take a penalty shot at the football goal.', 'competition', 'Football Ground'],
  ['Staircase scavenger', 'Find the sticker tucked beside the second-floor stairs.', 'collect', 'Staircase'],
  ['Prefect rematch', 'Win a playful round of corridor tag.', 'chase', 'East Corridor'],
  ['A+ in mischief', 'Get to class without being spotted while crouching.', 'reach', 'Classroom'],
  ['The lost lunchbox', 'Return a lunchbox to its owner in the garden.', 'collect', 'Garden'],
  ['Parking-lot slalom', 'Weave between the painted cones.', 'competition', 'Parking Area'],
  ['Noticeboard makeover', 'Add a smiley sticker to the student noticeboard.', 'prank', 'East Corridor'],
  ['Quiet hours', 'Explore the library stacks without disturbing anyone.', 'secret', 'Library'],
  ['Spirit day', 'Bring a school pennant to the assembly ground.', 'collect', 'Assembly Ground'],
  ['Friendly faculty', 'Share a joke with a teacher after class.', 'interact', 'Staff Room'],
  ['The last bell', 'Make it to the main entrance for dismissal.', 'reach', 'Main Entrance'],
  ['Campus celebrity', 'Complete one final school-wide scavenger hunt.', 'secret', 'Secret Room'],
];

export const missions: Mission[] = missionSeeds.map(([title, description, kind, target], index) => ({
  id: index + 1,
  title,
  description,
  kind,
  category: (
    ['story', 'side', 'daily', 'rival', 'prank', 'competition', 'chase', 'secret', 'competition'] as const
  )[Math.min(8, Math.floor(index / 5))]!,
  requiredLevel: [1, 5, 10, 20, 30, 40, 50, 65, 80][Math.min(8, Math.floor(index / 5))]!,
  target,
  xp: 80 + index * 3,
  coins: 20 + (index % 4) * 10,
}));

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
    const location =
      data.location && typeof data.location === 'object' ? (data.location as Record<string, unknown>) : {};
    const settings =
      data.settings && typeof data.settings === 'object' ? (data.settings as Record<string, unknown>) : {};
    const graphics = ['Low', 'Medium', 'High', 'Ultra'].includes(String(settings.graphics))
      ? String(settings.graphics)
      : initialSave.settings.graphics;
    return {
      ...freshSave(),
      gear: gear.map((_, i) => i).filter((i) => Array.isArray(data.gear) && data.gear.includes(i)),
      tokens: Array.isArray(data.tokens)
        ? [...new Set(data.tokens.filter((v): v is number => Number.isInteger(v) && v >= 0 && v < 12))]
        : [],
      pinned: Math.floor(boundedNumber(data.pinned, 1, 1, missions.length)),
      upper: data.upper === true,
      xp: boundedNumber(data.xp, 0, 0, Number.MAX_SAFE_INTEGER),
      coins: boundedNumber(data.coins, initialSave.coins, 0, Number.MAX_SAFE_INTEGER),
      trouble: Math.ceil(boundedNumber(data.trouble, 0, 0, 5)),
      playerName: typeof data.playerName === 'string' ? data.playerName.slice(0, 18) : initialSave.playerName,
      outfit: Math.floor(boundedNumber(data.outfit, 0, 0, 4)),
      location: {
        x: boundedNumber(location.x, initialSave.location.x, -58, 58),
        z: boundedNumber(location.z, initialSave.location.z, -57, 97),
      },
      completed: Array.isArray(data.completed)
        ? [
            ...new Set(
              data.completed.filter(
                (id): id is number => Number.isInteger(id) && Number(id) >= 1 && Number(id) <= missions.length,
              ),
            ),
          ]
        : [],
      inventory: Array.isArray(data.inventory)
        ? data.inventory.filter((item): item is string => typeof item === 'string').slice(0, 24)
        : [],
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

// Stored separately from keepsakes so a full bag doesn't prevent a purchase.
export const gear = [
  { name: 'Track shoes', cost: 85, effect: 'Sprint 15% faster' },
  { name: 'Relay badge', cost: 140, effect: 'Use 30% less sprint stamina' },
  { name: 'Lucky wristband', cost: 180, effect: 'Wider scoring zone for sports' },
] as const;
export function buyGear(data: SaveData, index: number) {
  const item = gear[index];
  if (!item || data.gear.includes(index) || data.coins < item.cost) return false;
  data.coins -= item.cost;
  data.gear.push(index);
  return true;
}
