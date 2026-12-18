import {
  endings,
  facingScreen,
  episodes,
  episode,
  rooms,
  upstairs,
  unlocked,
  newPatrol,
  patrolTick,
  roomX,
} from './game/bell';
import { direct, opening, setupShot, revealShots, schoolMoment } from './game/cinema';
import * as THREE from 'three';
import { App } from '@capacitor/app';
import {
  campaign,
  gear,
  buyGear,
  levelFromXp,
  loadSave,
  missions,
  rankForLevel,
  saveGame,
  xpToNextLevel,
  type Mission,
  type SaveData,
} from './game/progression';
import {
  createSchoolWorld,
  createStudent,
  resolveCollision,
  clearance,
  floorHeight,
  type SchoolWorld,
} from './game/world';
import { mountChallenge } from './game/challenges';
import { FrameBudget, qualityIndex, presets, pixelRatio } from './game/graphics';
import { paint } from './game/geometry';
import { pose } from './game/student';
import { campusGuide, itinerary, flick, isShot, isRace, effect, type PrankFx, type Stop } from './game/activities';
import '@fontsource/lilita-one/latin-400.css';
import '@fontsource/nunito-sans/latin-800.css';
import './style.css';

type Npc = {
  actor: THREE.Group;
  destination: THREE.Vector3;
  speed: number;
  mood: 'friendly' | 'curious' | 'silly' | 'prefect';
  pause: number;
  phase: number;
  node: number;
  stun: number;
  react: number;
};

type PaperPlane = {
  mesh: THREE.Group;
  velocity: THREE.Vector3;
  life: number;
};

type MissionFilter = 'bell' | 'all' | 'indoor' | 'mischief' | 'sports' | 'secret';
let endPuzzle: (() => void) | undefined;
let swipe: { x: number; y: number; id: number } | null = null;
let stepDistance = 0;
let movie: ReturnType<typeof direct> | undefined;
let guard = newPatrol(),
  planeLure = 0,
  broadcast = 0;
const onSecond = () => upstairs(player.position.x, player.position.y, player.position.z);

const gameRoot = document.querySelector<HTMLDivElement>('#game')!;
const overlay = document.querySelector<HTMLDivElement>('#overlay')!;
const world: SchoolWorld = createSchoolWorld();
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', alpha: false });
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
gameRoot.append(renderer.domElement);

const camera = new THREE.PerspectiveCamera(54, window.innerWidth / window.innerHeight, 0.1, 260);
const timer = new THREE.Timer();
const save: SaveData = loadSave();
const player = {
  position: new THREE.Vector3(save.location.x, save.upper ? 4.34 : 0.15, save.location.z),
  velocityY: 0,
  yaw: Math.PI,
  cameraYaw: 0,
  cameraPitch: 0.08,
  speed: 0,
  stamina: 100,
  crouching: false,
  skating: false,
  hiddenIn: '',
  grounded: true,
};

let activeMission: Mission | null = null;

let missionFilter: MissionFilter = 'all';
let menuOpen = true;
let pauseOpen = false;
let gameStarted = save.completed.length > 0;
let pendingOutfit = save.outfit;
let cameraDragging: { x: number; y: number; id: number } | null = null;
let joystickPointer: number | null = null;
let joyOrigin = { x: 0, y: 0 };
let joyAxis = { x: 0, y: 0 };
let lastTouchActionAt = 0;

let wave = 0,
  walkCycle = 0,
  boom = 6.4,
  grace = 0,
  prefectHitCooldown = 0,
  suspicion = 0,
  planeCooldown = 0,
  comboCount = 0,
  comboTimer = 0,
  screenShake = 0,
  goalCooldown = 0;

let stages: Stop[] = [],
  stage = 0,
  aim = -1,
  flight = 0,
  scored = false,
  exhausted = false,
  practice = false;

let directionTimer = 0,
  route = new THREE.Vector3(),
  mapTimer = 0;

const guide = campusGuide(world.blockers);
const shotStart = new THREE.Vector3(),
  shotEnd = new THREE.Vector3();

// Reusable scratch objects (zero per-frame GC allocations)
const up = new THREE.Vector3(0, 1, 0);
const cameraTarget = new THREE.Vector3();
const cameraPosition = new THREE.Vector3();
const cameraDirection = new THREE.Vector3();
const walkDirection = new THREE.Vector3();
const horizontalVelocity = new THREE.Vector3();
const moveInput = new THREE.Vector2();
const scratchOrigin = new THREE.Vector3();
const scratchDir = new THREE.Vector3();
const daylightSky = new THREE.Color(0x63c8ff);
const sunsetSky = new THREE.Color(0xff9d6c);
const nightSky = new THREE.Color(0x182545);
const fogTint = new THREE.Color(0xe9f7ff);
const currentSky = new THREE.Color();
const petalDummy = new THREE.Object3D();

const ball = new THREE.Mesh(
  new THREE.SphereGeometry(0.25, 14, 10),
  new THREE.MeshStandardMaterial({ color: 0xff721c, roughness: 0.5 }),
);
ball.visible = false;
world.scene.add(ball);

// Themed 3D Particle Burst System (confetti, bubbles, stink, paint, sparks, bell)
const sparkle = new THREE.InstancedMesh(
  new THREE.BoxGeometry(0.14, 0.22, 0.06),
  new THREE.MeshBasicMaterial(),
  56,
);
const spark = new THREE.Object3D(),
  burstAt = new THREE.Vector3(),
  sparkColor = new THREE.Color();
let burst = 0;
let burstStyle: PrankFx = 'confetti';
sparkle.frustumCulled = false;
sparkle.visible = false;
world.scene.add(sparkle);

const fxPalettes: Record<PrankFx, number[]> = {
  confetti: [0xffcc22, 0xff3b7d, 0x38e8da, 0xffffff],
  bubbles: [0x78e8ff, 0xc9f7ff, 0x3bc2ff, 0xffffff],
  stink: [0x8ee639, 0x5dc932, 0xd8f542, 0x3b8f29],
  paint: [0xff4b8b, 0xffd426, 0x32d4ff, 0x9b5bff],
  sparks: [0xffe94d, 0xff9e1f, 0xffffff, 0x4df0ff],
  bell: [0xffd83b, 0xff8a24, 0xfff5b8, 0xff5252],
};

function celebrate(fx: PrankFx = 'confetti', at: THREE.Vector3 = player.position) {
  burst = 1.15;
  burstStyle = fx;
  burstAt.copy(at);
  const palette = fxPalettes[fx];
  for (let i = 0; i < sparkle.count; i++) {
    sparkColor.setHex(palette[i % palette.length]!);
    sparkle.setColorAt(i, sparkColor);
  }
  if (sparkle.instanceColor) sparkle.instanceColor.needsUpdate = true;
  sparkle.visible = true;
}

function particles(dt: number) {
  if (!burst) return;
  burst = Math.max(0, burst - dt);
  const t = 1 - burst / 1.15;
  const floatUp = burstStyle === 'bubbles' || burstStyle === 'stink';
  const ringOut = burstStyle === 'bell';
  for (let i = 0; i < sparkle.count; i++) {
    spark.position.copy(burstAt);
    const angle = i * 2.39996;
    const spread = ringOut ? 5.2 * t : (floatUp ? 1.8 : 3.4) * t;
    spark.position.x += Math.sin(angle) * spread;
    spark.position.z += Math.cos(angle) * spread;
    if (floatUp) {
      spark.position.y += 1.0 + (2.6 + (i % 4) * 0.65) * t;
    } else if (ringOut) {
      spark.position.y += 1.8 + Math.sin(t * Math.PI) * 1.1;
    } else {
      spark.position.y += 1.3 + (5.2 + (i % 5)) * t - 8.2 * t * t;
    }
    spark.rotation.set(t * 7, i + t * 11, t * 6 + i);
    const sc = floatUp ? (0.8 + t * 1.1) * Math.min(1, burst * 3) : Math.min(1, burst * 4);
    spark.scale.setScalar(sc);
    spark.updateMatrix();
    sparkle.setMatrixAt(i, spark.matrix);
  }
  sparkle.instanceMatrix.needsUpdate = true;
  sparkle.visible = burst > 0;
}

// 3D Paper Airplanes (sandbox fun + stun prefect!)
const planes: PaperPlane[] = [];
const planeBodyMat = new THREE.MeshStandardMaterial({ color: 0xfffdf5, roughness: 0.6 });
const planeStripeMat = new THREE.MeshStandardMaterial({ color: 0xff4b7d, roughness: 0.5 });

const noseShape = new THREE.ConeGeometry(0.18, 0.72, 3);
const stripeShape = new THREE.BoxGeometry(0.06, 0.08, 0.52);
function createPaperPlaneMesh(): THREE.Group {
  const g = new THREE.Group();
  const nose = new THREE.Mesh(noseShape, planeBodyMat);
  nose.rotation.x = Math.PI / 2;
  nose.scale.set(1.6, 1, 0.35);
  const stripe = new THREE.Mesh(stripeShape, planeStripeMat);
  stripe.position.y = 0.04;
  g.add(nose, stripe);
  return g;
}

function throwPaperPlane() {
  if (planeCooldown > 0 || aim >= 0 || flight > 0) return;
  planeCooldown = 0.45;
  if (onSecond() && episode(activeMission?.id) && planeLure <= 0 && player.position.z > -24) {
    guard.distracted = 3.4;
    planeLure = 9;
    notify('Pike is watching the plane. Go!');
  }
  wave = 0.45;
  const mesh = createPaperPlaneMesh();
  const forwardX = Math.sin(player.yaw);
  const forwardZ = Math.cos(player.yaw);
  mesh.position.set(
    player.position.x + forwardX * 0.6,
    player.position.y + 1.55,
    player.position.z + forwardZ * 0.6,
  );
  mesh.rotation.y = player.yaw;
  world.scene.add(mesh);
  planes.push({
    mesh,
    velocity: new THREE.Vector3(forwardX * 16.5, 2.2, forwardZ * 16.5),
    life: 2.2,
  });
  sound(820, 0.24, 'triangle', 180);
  if (activeMission?.id === 63 && stage === 2 && near()) {
    guard.distracted = 3.4;
    finishStory(activeMission);
  }
}

function addChaosCombo(reason: string, baseCoins: number) {
  comboCount = Math.min(5, comboCount + 1);
  comboTimer = 5.5;
  const launcherBonus = save.gear.includes(3) ? 1.5 : 1;
  const reward = Math.round(baseCoins * comboCount * launcherBonus);
  save.coins += reward;
  syncTopCoins();
  notify(`${reason} · ${comboCount}x CHAOS (+${reward} coins!)`);
  const badge = document.getElementById('combo-badge');
  if (badge) {
    badge.textContent = `${comboCount}x CHAOS!`;
    badge.hidden = false;
    badge.classList.remove('pop');
    void badge.offsetWidth;
    badge.classList.add('pop');
  }
}

function updatePlanes(dt: number) {
  planeCooldown = Math.max(0, planeCooldown - dt);
  for (let i = planes.length - 1; i >= 0; i--) {
    const pl = planes[i]!;
    pl.life -= dt;
    pl.velocity.y -= dt * 3.8;
    pl.mesh.position.addScaledVector(pl.velocity, dt);
    pl.mesh.rotation.z = Math.sin(pl.life * 14) * 0.22;

    let hitNpc = false;
    for (const n of npcs) {
      if (pl.mesh.position.distanceTo(n.actor.position) < 1.35) {
        hitNpc = true;
        celebrate('confetti', pl.mesh.position);
        if (n.mood === 'prefect') {
          n.stun = 3.2;
          screenShake = 0.25;
          sound(210, 0.16, 'sawtooth');
          addChaosCombo('Prefect bonked! Stunned 3s', 5);
        } else {
          n.react = 1.4;
          n.pause = 1.2;
          sound(780, 0.11, 'triangle');
          addChaosCombo('Direct paper plane hit!', 3);
        }
        break;
      }
    }

    if (hitNpc || pl.life <= 0 || pl.mesh.position.y <= floorHeight(pl.mesh.position) + 0.08) {
      world.scene.remove(pl.mesh);
      planes.splice(i, 1);
    }
  }
}

let sprintHeld = false;
let lastAutoSave = 0;
let notificationTimer = 0;
let chaseTimer = 0;
let competitionTimer = 0;
let dayClock = 8.25;
let lastBellHour = 8;
let soundContext: AudioContext | null = null;
let musicTimer = 0;
let musicIndex = 0;
let musicInMenu = true;
let overlayModal: string | null = null;
const keys = new Set<string>();

let playerGroup = createStudent(save.outfit);
playerGroup.position.copy(player.position);
world.scene.add(playerGroup);

const coinGeometry = new THREE.CylinderGeometry(0.36, 0.36, 0.12, 14);
coinGeometry.rotateX(Math.PI / 2);
// Both sides of every coin share one tiny, offline star medallion.
function coinFinish() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.translate(64, 64);
  const metal = ctx.createLinearGradient(-28, -60, 28, 60);
  metal.addColorStop(0, '#fff7a0');
  metal.addColorStop(0.5, '#ffd72a');
  metal.addColorStop(1, '#f48a0d');
  ctx.fillStyle = '#a6490a';
  ctx.fillRect(-64, -64, 128, 128);
  for (const radius of [59, 48]) {
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fillStyle = radius === 59 ? metal : '#eb8411';
    ctx.fill();
  }
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 ? 21 : 44;
    const angle = (i * Math.PI) / 5;
    ctx.lineTo(Math.sin(angle) * radius, -Math.cos(angle) * radius);
  }
  ctx.fillStyle = '#fff6a4';
  ctx.fill();
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  // Keep the extruded edge gold without introducing a second material.
  const uv = coinGeometry.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) {
    if (Math.abs(coinGeometry.getAttribute('normal').getZ(i)) < 0.5) uv.setXY(i, 0.5, 0.92);
  }
  return new THREE.MeshBasicMaterial({ map });
}
const gold = coinFinish();
const tokens = [
  [-4, 1],
  [4, -4],
  [-18, -8],
  [16, -7],
  [-21, -20],
  [20.5, -25],
  [-34, -19],
  [34, 15],
  [-29, 10],
  [0, 22],
  [-7, 42],
  [12, 62],
].map(([x, z], i) => {
  const token = new THREE.Mesh(coinGeometry, gold);
  token.position.set(x!, i === 5 ? 5.9 : 1.1, z!);
  token.visible = !save.tokens.includes(i);
  world.scene.add(token);
  return token;
});

function syncTopCoins() {
  const pill = document.querySelector('.coin-pill');
  if (pill) pill.textContent = '★ ' + save.coins;
}

function updateTokens(time: number) {
  for (const [i, token] of tokens.entries()) {
    if (!token.visible) continue;
    token.rotation.y = time * 2.4 + i;
    token.position.y = (i === 5 ? 5.9 : 1.1) + 0.16 * Math.sin(3.2 * time + i);
    if (token.position.distanceToSquared(player.position) < 3.2) {
      token.visible = false;
      save.tokens.push(i);
      save.coins += 10;
      sound(980, 0.12, 'triangle');
      celebrate('sparks', token.position);
      syncTopCoins();
      notify('Campus coin ' + save.tokens.length + ' / ' + tokens.length + ' · +10 coins!');
      updateSave();
    }
  }
}

const missionMarker = new THREE.Group();
const markerRing = new THREE.Mesh(
  new THREE.TorusGeometry(0.82, 0.12, 8, 24),
  new THREE.MeshBasicMaterial({ color: 0xffd82b }),
);
markerRing.rotation.x = Math.PI / 2;
const markerArrow = new THREE.Mesh(
  new THREE.ConeGeometry(0.42, 0.88, 8),
  new THREE.MeshBasicMaterial({ color: 0xffd82b }),
);
markerArrow.position.y = 2.95;
markerArrow.rotation.z = Math.PI;
missionMarker.add(markerRing, markerArrow);
world.scene.add(missionMarker);

const npcWaypoints = world.npcWaypoints;
const npcs: Npc[] = [];
const npcContainer = new THREE.Group();
world.scene.add(npcContainer);
const outdoorCount = 9;
const wantedNpcCount = outdoorCount + 2;

// 3D Prefect Vision Cone (shows patrol sightline for stealth & mischief!)
const visionConeMat = new THREE.MeshBasicMaterial({
  color: 0xffd645,
  transparent: true,
  opacity: 0.22,
  side: THREE.DoubleSide,
  depthWrite: false,
});
const visionCone = new THREE.Mesh(new THREE.CircleGeometry(9.5, 20, -Math.PI / 4, Math.PI / 2), visionConeMat);
visionCone.rotation.x = -Math.PI / 2;
visionCone.rotation.z = -Math.PI / 2;
visionCone.position.y = 0.08;

for (let index = 0; index < wantedNpcCount; index++) {
  const npc = createStudent((index + 1) % 5, 0.91 + (index % 3) * 0.04, index + 1);
  const indoors = index >= outdoorCount;
  const node = indoors ? (index - outdoorCount) * 3 : index;
  const start = (indoors ? world.wingWaypoints : npcWaypoints)[node]!.clone();
  npc.position.copy(start);
  if (index === 0) npc.add(visionCone);
  npcContainer.add(npc);
  npcs.push({
    actor: npc,
    destination: start.clone(),
    node,
    speed: 1.1 + Math.random() * 0.72,
    mood: index === 0 ? 'prefect' : (['friendly', 'curious', 'silly'] as const)[index % 3]!,
    pause: Math.random() * 2.5,
    phase: Math.random() * Math.PI * 2,
    stun: 0,
    react: 0,
  });
}

function esc(value: string): string {
  return value.replace(
    /[&<>"']/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!,
  );
}

function currentLevel(): number {
  return levelFromXp(save.xp);
}

function xpIntoLevel(): number {
  let remaining = save.xp;
  for (let level = 1; level < currentLevel(); level++) remaining -= xpToNextLevel(level);
  return remaining;
}

function updateSave(): void {
  try {
    if (!menuOpen) {
      save.location = { x: player.position.x, z: player.position.z };
      save.upper = player.position.y > 3;
      save.pinned = activeMission?.id ?? 1;
      save.stage = activeMission && !isRace(activeMission.id) ? stage : 0;
    }
    saveGame(save);
  } catch (error) {
    notify('Could not save your progress on this device.');
    console.error('Save failed', error);
  }
}

function notify(message: string): void {
  const status = document.querySelector<HTMLDivElement>('#toast');
  if (!status) return;
  status.textContent = message;
  status.classList.add('visible');
  window.clearTimeout(notificationTimer);
  notificationTimer = window.setTimeout(() => status.classList.remove('visible'), 2700);
}

function sound(
  frequency: number,
  duration = 0.12,
  type: OscillatorType = 'sine',
  end = frequency,
  volume = 1,
): void {
  if (document.hidden) return;
  try {
    soundContext ??= new AudioContext();
    if (save.settings.effects <= 0) return;
    if (soundContext.state === 'suspended') void soundContext.resume();
    const oscillator = soundContext.createOscillator();
    const gain = soundContext.createGain();
    const now = soundContext.currentTime;
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    oscillator.frequency.exponentialRampToValueAtTime(end, now + duration);
    gain.gain.setValueAtTime(Math.max(0.001, save.settings.effects / 100) * 0.08 * volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    oscillator.connect(gain);
    gain.connect(soundContext.destination);
    oscillator.start(now);
    oscillator.stop(now + duration);
  } catch (error) {
    console.warn('Audio could not be initialized', error);
  }
}

function startMusic(inMenu: boolean): void {
  musicInMenu = inMenu;
  if (musicTimer) window.clearInterval(musicTimer);
  musicTimer = 0;
  if (!soundContext || save.settings.music <= 0) return;
  const menuNotes = [392, 493.88, 587.33, 493.88, 440, 523.25, 659.25, 523.25];
  const gameNotes = [261.63, 329.63, 392, 329.63, 293.66, 349.23, 440, 349.23];
  const sequence = inMenu ? menuNotes : gameNotes;
  musicIndex = 0;
  const playNote = () => {
    // Bug fix: never queue notes while tab/app is hidden or AudioContext is suspended!
    if (document.hidden || !soundContext || soundContext.state !== 'running' || save.settings.music <= 0) return;
    const oscillator = soundContext.createOscillator();
    const gain = soundContext.createGain();
    const now = soundContext.currentTime;
    oscillator.type = 'triangle';
    oscillator.frequency.setValueAtTime(sequence[musicIndex % sequence.length]!, now);
    gain.gain.setValueAtTime(Math.max(0.001, save.settings.music / 100) * 0.024, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
    oscillator.connect(gain);
    gain.connect(soundContext.destination);
    oscillator.start(now);
    oscillator.stop(now + 0.46);
    musicIndex++;
  };
  playNote();
  musicTimer = window.setInterval(playNote, 540);
}

function playJingle(): void {
  sound(523.25, 0.11, 'triangle');
  window.setTimeout(() => sound(659.25, 0.12, 'triangle'), 95);
  window.setTimeout(() => sound(783.99, 0.22, 'triangle'), 195);
}

function makeModal(title: string, content: string, className = ''): void {
  stopInput();
  endPuzzle?.();
  endPuzzle = undefined;
  overlayModal = title;
  const modal = document.querySelector<HTMLDivElement>('#modal');
  if (!modal) return;
  modal.innerHTML = `<section class="modal-card ${className}"><div class="modal-ribbon"><span>SCHOOL SIMULATOR 3D</span><h2>${title}</h2><button class="close-button" data-action="close-modal" aria-label="Close">✕</button></div><div class="modal-body">${content}</div></section>`;
  modal.classList.add('shown');
}

function closeModal(): void {
  endPuzzle?.();
  endPuzzle = undefined;
  overlayModal = null;
  document.querySelector('#modal')?.classList.remove('shown');
}

function renderMenu() {
  overlay.innerHTML = `
 <div class="title-screen">
   <div class="title-lockup">
    <div class="title-badge">★ THE BELL CLUB ★</div>
    <h1 aria-label="School Simulator 3D"><b>SCHOOL</b><span>SIMULATOR</span><em>3D</em></h1>
    <button class="start" data-action="play"><i></i>${gameStarted || save.completed.length ? 'PLAY ON!' : 'PLAY!'}</button>
    <div class="menu-tools">
     <button class="cartoon-btn btn-sky" data-action="character">👕 HERO</button>
     <button class="cartoon-btn btn-pink" data-action="achievements">🏆 AWARDS</button>
    </div>
   </div>
   <button data-action="bell" class="story-launch"><span>2F</span><strong>${save.completed.includes(66) ? 'REPLAY FINALE' : 'THE MISSING BELL'}</strong><small>${save.completed.includes(66) ? 'CASE CLOSED' : 'STORY  ·  ' + (save.completed.filter((id) => !!episode(id)).length + 1) + ' / 6'}  ▸</small></button>
   <div class="corners"><button class="cartoon-round btn-cream" data-action="settings" aria-label="Settings">⚙</button><button class="cartoon-round btn-sky" data-action="credits" aria-label="Credits">i</button></div>
 </div><div id="modal"></div><div id="toast" role="status"></div>`;
  menuOpen = true;
  pauseOpen = false;
  overlayModal = null;
}

function renderHud(): void {
  const rank = rankForLevel(currentLevel());
  const requirement = xpToNextLevel(currentLevel());
  const progress = Math.min(100, (xpIntoLevel() / requirement) * 100);
  const isPrank = activeMission?.kind === 'prank';
  const hasSkate = save.gear.includes(5);
  overlay.innerHTML = `
    <header class="hud-top">
      <div class="rank-pill"><span>LV ${currentLevel()}</span><strong>${esc(rank)}</strong><div class="xp-track"><i style="width:${currentLevel() === 100 ? 100 : progress}%"></i></div></div>
      <div class="hud-top-right"><span class="coin-pill">★ ${save.coins}</span><button class="icon-button" data-action="pause" aria-label="Pause"><i></i></button></div>
    </header>
    <button class="objective-card ${isPrank ? 'prank-card' : ''}" data-action="missions" aria-label="Missions">
      <small>${activeMission ? (isPrank ? '😈 MISCHIEF #' : 'MISSION #') + activeMission.id : 'FREE PLAY'}</small><strong>${esc(activeMission?.title ?? 'Campus Legend')}</strong><p id="objective-copy"></p>
    </button>
    <div class="trouble-panel"><span class="stars"></span><div id="suspicion-meter" hidden><span>👀</span><div class="sus-track"><i id="sus-bar"></i></div></div><div id="combo-badge" hidden></div></div>
    <button class="minimap" data-action="map" aria-label="Map"><canvas id="minimap" width="176" height="176"></canvas><span>N</span></button>
    <div class="guidance"><b id="bearing">➤</b><span id="distance"></span></div>
    <div id="patrol" hidden><span></span><i></i></div>
    <div id="flick-line"  hidden></div>
    <div class="status-bottom"><div class="stamina-block"><span>⚡</span><div class="stamina-track"><i id="stamina-bar"></i></div></div><span id="clock-label"></span></div>
    <div class="controls">
      <div class="joystick" id="joystick"><div class="joy-base"></div><div class="joy-knob" id="joy-knob"></div></div>
      <div class="right-controls">
        <button class="control-button small-control btn-purple" data-action="toss"><span>✈</span><small>Plane</small></button>
        <button class="control-button small-control btn-teal" data-action="crouch"><span>⌄</span><small>Sneak</small></button>
        <button class="control-button small-control btn-sky" data-action="sprint"><span>»</span><small>Run</small></button>
        <button class="control-button btn-mint" data-action="jump"><span>↑</span><small>Jump</small></button>
        <button class="control-button action-control" id="action-button" data-action="interact"><span>★</span><small>Action</small></button>
      </div>
    </div>
    <nav class="bottom-nav">
      <button data-action="missions">📋 Quests</button>
      <button data-action="inventory">🎒 Shop</button>
      ${hasSkate ? '<button data-action="skate" id="skate-btn">🛹 Skate</button>' : ''}
      <button data-action="emote">👋 Wave</button>
    </nav>
    <div id="modal"></div><div id="toast" role="status"></div>`;
  menuOpen = false;
  pauseOpen = false;
  overlayModal = null;
  mapTimer = 0;
  directionTimer = 0;
  document.querySelector('[data-action="crouch"]')?.classList.toggle('active', player.crouching);
  document.querySelector('[data-action="sprint"]')?.classList.toggle('active', sprintHeld);
  document.querySelector('#skate-btn')?.classList.toggle('active', player.skating);
  updateHud(0);
}

function applyControlSettings(): void {
  const rootStyle = document.documentElement.style;
  rootStyle.setProperty('--control-scale', String(save.settings.controlScale));
  rootStyle.setProperty('--joystick-offset-x', `${save.settings.joystickOffsetX}px`);
  rootStyle.setProperty('--buttons-offset-x', `${save.settings.buttonsOffsetX}px`);
  rootStyle.setProperty('--controls-offset-y', `${save.settings.controlsOffsetY}px`);
}

function renderPause(): void {
  stopInput();
  updateSave();
  overlay.innerHTML = `
    <div class="pause-screen"><div class="pause-card">
      <div class="modal-ribbon"><span>SCHOOL SIMULATOR 3D</span><h1>PAUSED</h1></div>
      <div class="pause-actions">
        <button class="cartoon-btn btn-gold full-button" data-action="resume">▶ BACK TO SCHOOL</button>
        <button class="cartoon-btn btn-sky full-button" data-action="missions">📋 CAMPUS QUESTS</button>
        <button class="cartoon-btn btn-mint full-button" data-action="inventory">🎒 BAG & SHOP</button>
        <button class="cartoon-btn btn-cream full-button" data-action="settings">⚙ SETTINGS</button>
        <button class="cartoon-btn btn-pink full-button" data-action="menu">⌂ MAIN MENU</button>
      </div>
    </div></div><div id="modal"></div><div id="toast" role="status"></div>`;
  pauseOpen = true;
  menuOpen = false;
}

function enterGame(): void {
  gameStarted = true;
  ball.visible = flight > 0;
  playerGroup.position.copy(player.position);
  playerGroup.scale.y = player.crouching ? 0.76 : 1;
  playerGroup.rotation.y = player.yaw;
  updateCamera(0, true);
  renderHud();
  sound(440, 0.06, 'triangle');
  void soundContext?.resume();
  startMusic(false);
}

function openCharacter(): void {
  pendingOutfit = save.outfit;
  makeModal(
    'Make Your Hero',
    `
    <div class="character-preview"><div class="preview-person outfit-${save.outfit}">☺</div></div>
    <label class="field-label">STUDENT NAME<input id="name-input" maxlength="18" value="${esc(save.playerName)}" /></label>
    <p class="field-label">CHOOSE JACKET COLOR</p>
    <div class="outfit-row">${[0, 1, 2, 3, 4].map((index) => `<button class="outfit-swatch outfit-${index} ${index === save.outfit ? 'selected' : ''}" data-outfit="${index}" aria-label="Outfit ${index + 1}"></button>`).join('')}</div>
    <button class="cartoon-btn btn-gold full-button" data-action="save-character">LOOKS AWESOME!</button>`,
  );
}

function openSettings(): void {
  makeModal(
    'Game Settings',
    `
    <label class="setting-row"><span>CAMERA SPEED</span><input id="sensitivity" type="range" min="0.5" max="2" step="0.1" value="${save.settings.sensitivity}" /><b id="sensitivity-value">${save.settings.sensitivity.toFixed(1)}×</b></label>
    <label class="setting-row"><span>GRAPHICS</span><input id="graphics" type="range" min="0" max="3" step="1" value="${qualityIndex(save.settings.graphics)}" /><b>${save.settings.graphics}</b></label>
    <div class="gfx-info"><span id="resolution">${resolution()}</span> · Auto resolution · Low saves battery</div>
    <label class="setting-row"><span>MUSIC</span><input id="music-volume" type="range" min="0" max="100" step="1" value="${save.settings.music}" /><b>${save.settings.music}%</b></label>
    <label class="setting-row"><span>SOUND FX</span><input id="effects-volume" type="range" min="0" max="100" step="1" value="${save.settings.effects}" /><b>${save.settings.effects}%</b></label>
    <label class="setting-row"><span>BUTTON SIZE</span><input id="control-scale" type="range" min="0.8" max="1.25" step="0.05" value="${save.settings.controlScale}" /><b>${Math.round(save.settings.controlScale * 100)}%</b></label>
    <label class="setting-row"><span>JOYSTICK X</span><input id="joystick-offset" type="range" min="-40" max="40" step="2" value="${save.settings.joystickOffsetX}" /><b>${save.settings.joystickOffsetX}px</b></label>
    <label class="setting-row"><span>BUTTONS X</span><input id="buttons-offset" type="range" min="-40" max="40" step="2" value="${save.settings.buttonsOffsetX}" /><b>${save.settings.buttonsOffsetX}px</b></label>
    <label class="setting-row"><span>CONTROLS Y</span><input id="controls-height" type="range" min="-30" max="30" step="2" value="${save.settings.controlsOffsetY}" /><b>${save.settings.controlsOffsetY}px</b></label>
    <button class="cartoon-btn btn-purple full-button" data-action="intro">▶ REPLAY OPENING</button>
    <p class="modal-note">Controls: WASD/Arrows to move · Space to jump · E for Action · C to sneak/hide · F to toss paper planes · R to skateboard!</p>`,
  );
}

function missionMatchesFilter(m: Mission, filter: MissionFilter): boolean {
  if (filter === 'indoor')
    return world.landmarks.some((l) => l.name === m.target && l.kind === 'building') || m.target === 'Secret Room';
  if (filter === 'bell') return !!episode(m.id);
  if (filter === 'mischief') return m.kind === 'prank' || m.kind === 'chase';
  if (filter === 'sports') return m.kind === 'competition';
  if (filter === 'secret') return m.kind === 'secret' || m.kind === 'reach';
  return true;
}

function openMissions(): void {
  const open = campaign.filter((mission) => !save.completed.includes(mission.id));
  const available = open.filter(canStart);
  const filtered = available.filter((m) => missionMatchesFilter(m, missionFilter));
  const locked = open.filter((m) => !canStart(m) && missionMatchesFilter(m, missionFilter));
  const active = activeMission;
  const tab = (key: MissionFilter, label: string) =>
    `<button class="filter-tab ${missionFilter === key ? 'active' : ''}" data-filter="${key}">${label}</button>`;
  makeModal(
    'Campus Quests',
    `
    <p class="modal-note"><b>${save.completed.length} / ${missions.length}</b> done · <b>${save.xp} XP</b> · Tap any quest to track it!</p>
    ${active ? `<div class="mission-current"><span>${active.kind === 'prank' ? '😈 ACTIVE MISCHIEF' : '⭐ ACTIVE QUEST'}</span><strong>${esc(active.title)}</strong><p>${esc(active.description)}</p><button class="cartoon-btn btn-gold full-button" data-action="track-mission">KEEP TRACKING</button></div>` : ''}
    <div class="filter-tabs">${tab('all', 'ALL')}${tab('bell', '2F STORY')}${tab('indoor', 'INDOOR')}${tab('mischief', '😈 MISCHIEF')}${tab('sports', '🏀 SPORTS')}${tab('secret', '🗝 SECRETS')}</div>
    <div class="mission-list">${filtered.map((mission) => `<button class="mission-row ${mission.kind === 'prank' ? 'is-prank' : ''}" data-mission="${mission.id}"><span class="mission-number">${mission.kind === 'prank' ? '😈' : String(mission.id).padStart(2, '0')}</span><span><b>${esc(mission.title)}</b><small>${mission.kind.toUpperCase()} · ${esc(mission.target)} · +${mission.xp} XP · ★${mission.coins}</small></span><i>›</i></button>`).join('') || '<p class="modal-note">No open quests in this tab right now—try another tab or level up!</p>'}</div>
    ${missionFilter === 'bell' ? '<p class="modal-note">Finish the chapters in order. Use the stairs to the right of the main entrance. Follow each clue, then check the mission card for your next move.</p>' : ''}
    ${locked.length && !episode(locked[0]?.id) ? `<p class="modal-note">Next unlock: <b>${esc(locked[0]!.title)}</b> at Level ${locked[0]!.requiredLevel} (${locked.length} more locked).</p>` : ''}`,
  );
}

function openInventory(): void {
  makeModal(
    'Bag & Gear Shop',
    `
    <div class="inventory-stats"><div><b>${save.inventory.length}</b><small>KEEPSAKES</small></div><div><b>★ ${save.coins}</b><small>COINS</small></div><div><b>${save.completed.length}</b><small>QUESTS</small></div></div>
    <p class="modal-note">Golden Campus Coins found: <b>${save.tokens.length} / ${tokens.length}</b></p>
    <div class="mission-list">${gear.map((item, i) => `<button class="mission-row" data-gear="${i}" ${save.gear.includes(i) || save.coins < item.cost ? 'disabled' : ''}><span class="mission-number">${['👟', '🏅', '🎯', '💨', '🥷', '🛹'][i] ?? '★'}</span><span><b>${item.name}</b><small>${item.effect}</small></span><strong class="shop-tag ${save.gear.includes(i) ? 'owned' : ''}">${save.gear.includes(i) ? 'OWNED' : '★ ' + item.cost}</strong></button>`).join('')}</div>
    ${save.inventory.length ? `<div class="item-grid">${save.inventory.map((item, index) => `<div class="inventory-item"><span>${['📒', '🏀', '🔔', '🎭', '✨'][index % 5]}</span><b>${esc(item)}</b></div>`).join('')}</div>` : '<div class="empty-bag">Complete pranks, collectables & secret locks to fill your trophy bag!</div>'}`,
  );
}

function openAchievements(): void {
  const prankCount = save.completed.filter((id) => missions[id - 1]?.kind === 'prank').length;
  const items = [
    ['First Day', 'Start your school story.', gameStarted],
    ['Campus Explorer', 'Complete 5 activities.', save.completed.length >= 5],
    ['Prankster Pro', 'Pull off 3 mischief pranks.', prankCount >= 3],
    ['Busy Bee', 'Complete 15 activities.', save.completed.length >= 15],
    ['School Celebrity', 'Reach level 10.', currentLevel() >= 10],
    [
      'Clean Getaway',
      'Finish a chase with no trouble.',
      save.trouble === 0 && save.completed.some((id) => missions[id - 1]?.kind === 'chase'),
    ],
    ['Ultimate Chaos King', 'Reach level 100.', currentLevel() >= 100],
  ] as const;
  makeModal(
    'Hall of Fame',
    `<div class="achievement-list">${items.map(([name, description, done]) => `<div class="achievement-row ${done ? 'unlocked' : ''}"><span>${done ? '🏆' : '☆'}</span><div><b>${name}</b><small>${description}</small></div><strong>${done ? 'EARNED' : 'LOCKED'}</strong></div>`).join('')}</div>`,
  );
}

function openMap(): void {
  const list = world.landmarks
    .map(
      (landmark) =>
        `<div class="map-list-row"><span class="map-dot ${landmark.kind}"></span><b>${esc(landmark.name)}</b><small>${Math.round(player.position.distanceTo(landmark.position))}m</small></div>`,
    )
    .join('');
  makeModal(
    'Campus Map',
    `<p class="modal-note"><b>2F · East stairs</b> lead to the Film Theatre, Costume Loft, Clock Workshop, Radio Booth and Trophy Gallery.<br>Walk through the Computer Lab to reach the North Wing. From left to right · Art, Music, 8B, Robotics and Planetarium.</p><div class="big-map"><canvas id="large-map" width="320" height="320"></canvas></div><div class="map-list">${list}</div>`,
  );
  drawLargeMap();
}

function openCredits(): void {
  makeModal(
    'Credits',
    `<p class="credits-copy"><b>School Simulator 3D · Mischief Edition</b><br>Explore an offline cartoon campus.<br><br>Includes interactive mischief pranks, stealth hiding spots, 3D paper-plane launcher, bounce pads, skateboard mode, and ${missions.length} campus quests.<br><br>Built with Three.js, TypeScript, Vite, and Capacitor.</p>`,
  );
}

function pin(m: Mission | null, resume = false) {
  activeMission = m;
  guard = newPatrol();
  planeLure = 0;
  stages = m ? itinerary(m, world.landmarks) : [];
  stage = resume && m && m.id === save.pinned && !isRace(m.id) && save.stage < stages.length ? save.stage : 0;
  broadcast = m?.id === 64 && stage === 2 ? 18 : 0;
  practice = false;
  aim = -1;
  flight = competitionTimer = chaseTimer = directionTimer = 0;
  ball.visible = false;
}

function canStart(m: Mission) {
  return m.requiredLevel <= currentLevel() && unlocked(m.id, save.completed);
}
function nextMission() {
  return campaign.find((m) => !save.completed.includes(m.id) && canStart(m)) ?? null;
}

function setMission(m: Mission) {
  if (save.completed.includes(m.id) || !canStart(m)) return;
  if (activeMission !== m) pin(m);
  closeModal();
  renderHud();
  updateSave();
}

function completeMission(m: Mission, fx: PrankFx = 'confetti') {
  if (m !== activeMission || save.completed.includes(m.id) || !canStart(m)) return;
  const before = currentLevel();
  save.completed.push(m.id);
  world.showReward(m.id);
  save.xp += m.xp;
  const prankBonus = m.kind === 'prank' && save.gear.includes(3) ? Math.round(m.coins * 0.5) : 0;
  save.coins += m.coins + prankBonus;
  if (m.kind === 'collect' || m.kind === 'secret' || m.kind === 'prank') {
    if (!save.inventory.includes(m.title) && save.inventory.length < missions.length) save.inventory.push(m.title);
  }
  if (m.kind === 'prank') save.trouble = Math.min(5, save.trouble + 1);
  if (m.kind === 'chase') save.trouble = 0;
  player.stamina = Math.min(100, player.stamina + 35);
  suspicion = 0;
  const story = episode(m.id);
  const nextChapter = story && episode(m.id + 1) ? missions[m.id] : null;
  pin(nextChapter ?? nextMission());
  updateSave();
  celebrate(fx, player.position);
  screenShake = m.kind === 'prank' ? 0.28 : 0.14;
  if (fx === 'bubbles') sound(160, 0.45, 'sine', 1250);
  if (fx === 'bell') sound(1318, 0.65, 'sine', 1300, 0.55);
  if (fx === 'stink') sound(270, 0.32, 'sawtooth', 58, 0.6);
  if (m.kind === 'secret') sound(145, 0.23, 'square', 360, 0.4);
  playJingle();

  const rank = document.querySelector('.rank-pill');
  if (rank) {
    const lvSpan = rank.querySelector('span');
    const rkStrong = rank.querySelector('strong');
    const xpBar = rank.querySelector('i');
    if (lvSpan) lvSpan.textContent = 'LV ' + currentLevel();
    if (rkStrong) rkStrong.textContent = rankForLevel(currentLevel());
    if (xpBar)
      xpBar.style.width =
        (currentLevel() === 100 ? 100 : (100 * xpIntoLevel()) / xpToNextLevel(currentLevel())) + '%';
  }
  syncTopCoins();
  const next = activeMission;
  const objCard = document.querySelector('.objective-card');
  if (objCard) {
    objCard.classList.toggle('prank-card', next?.kind === 'prank');
    const sm = objCard.querySelector('small');
    const st = objCard.querySelector('strong');
    if (sm)
      sm.textContent = next ? (next.kind === 'prank' ? '😈 MISCHIEF #' : 'MISSION #') + next.id : 'FREE PLAY';
    if (st) st.textContent = next?.title ?? 'Campus Legend';
  }
  notify(
    (next
      ? before < currentLevel()
        ? 'LEVEL UP! LV ' + currentLevel() + ' · '
        : 'MISSION CLEAR! '
      : 'ALL QUESTS DONE! ') +
      '+' +
      m.xp +
      ' XP · ★' +
      (m.coins + prankBonus),
  );
  const shots = story ? revealShots(story) : schoolMoment(m.id);
  if (shots.length)
    playScene(shots, () => {
      notify('★ ' + m.title + '  ·  +' + m.xp + ' XP  ·  +' + (m.coins + prankBonus) + ' coins');
    });
}

function near() {
  const target = stages[stage]?.at;
  if (!target || player.position.distanceTo(target) > 2.35) return false;
  scratchOrigin.copy(player.position);
  scratchOrigin.y += 1.18;
  scratchDir.copy(target).sub(player.position);
  const length = scratchDir.length();
  return length < 0.1 || clearance(scratchOrigin, scratchDir.normalize(), length, world.blockers) >= length - 0.01;
}

function startInteractiveTask(m: Mission, replay = false) {
  makeModal(esc(m.title), '<div id="board"></div>', 'challenge-card');
  const easy = save.gear.includes(2) || (m.kind === 'prank' && save.gear.includes(3));
  endPuzzle = mountChallenge(document.getElementById('board')!, m, easy, sound, () => {
    closeModal();
    if (replay) {
      celebrate(effect(m));
      playJingle();
      notify('Practice complete!');
      return;
    }
    if (episode(m.id)) {
      stage = 2;
      directionTimer = 0;
      broadcast = m.id === 64 ? 18 : 0;
      updateSave();
      sound(740, 0.22, 'triangle', 1270);
      notify(endings[m.id]!.hint);
      return;
    }
    if (m.kind === 'prank') addChaosCombo('MISCHIEF!', 6);
    if (m.id === 1) wave = 1;
    completeMission(m, effect(m));
  });
}

function releaseShot(dx: number, up: number) {
  const hoop = shotEnd.x < 0;
  const result = flick(dx, up, innerHeight, hoop, save.gear.includes(2));
  if (!result.enough) {
    notify('Swipe higher to add power!');
    return;
  }
  scored = result.scored;
  aim = -1;
  flight = 1;
  shotStart.copy(player.position);
  shotStart.y += hoop ? 2.12 : 0.32;
  shotStart.x += 0.44;
  if (hoop) shotStart.z += 0.31;
  ball.position.copy(shotStart);
  ball.visible = true;
  if (hoop) {
    if (!scored) shotEnd.z += Math.sign(result.slope) * Math.max(1.2, Math.abs(result.slope) * 4);
  } else {
    shotEnd.z += result.slope * 5;
    shotEnd.y = scored ? 1.85 : 0.65;
    if (!scored && Math.abs(result.slope) < 0.3) shotEnd.x -= 1.5;
  }
  sound(260, 0.18, 'triangle', 75);
}

function finishStory(m: Mission) {
  if (m.kind === 'prank') addChaosCombo('BELL CLUB!', 6);
  completeMission(m, effect(m));
}
function doAction() {
  const m = activeMission;
  if (flight || chaseTimer || competitionTimer) return;
  if (aim >= 0) {
    aim = -1;
    practice = false;
    stopInput();
    return;
  }
  if (m && near()) {
    const story = episode(m.id);
    if (story) {
      if (stage === 0) {
        stage = 1;
        directionTimer = 0;
        updateSave();
        playScene(setupShot(story), () => notify('Got ' + story.item + ' · Head to ' + rooms[story.station]));
      } else if (stage === 1) startInteractiveTask(m);
      else if ((m.id === 61 || m.id === 66) && (!player.crouching || !player.grounded))
        notify(endings[m.id]!.hint);
      else if (m.id === 63) throwPaperPlane();
      else if (m.id === 62 && !facingScreen(player.cameraYaw))
        notify('Turn the camera toward the rabbit silhouette.');
      else {
        if (m.id === 62) sound(1200, 0.075, 'triangle', 175);
        finishStory(m);
      }
      return;
    }
    if (m.kind === 'reach') {
      notify([8, 42].includes(m.id) ? 'Sneak inside the ring while crouching!' : 'Step into the ring!');
      return;
    }
    if (m.kind === 'chase') {
      pursuit = 0;
      const prefect = npcs[0]!;
      prefect.actor.position.set(1, 0.15, -10);
      prefect.pause = 0;
      prefect.stun = 0;
      save.trouble = Math.max(3, save.trouble);
      chaseTimer = 10;
      grace = 1.1;
      notify('RUN! Dodge the red-cap prefect for 10s (or bonk him with a paper plane!)');
      return;
    }
    if (isShot(m.id)) {
      beginShot(m);
      return;
    }
    if (stage + 1 < stages.length) {
      stage++;
      directionTimer = 0;
      sound(720, 0.11, 'triangle');
      celebrate('sparks', player.position);
      if (isRace(m.id)) {
        competitionTimer = m.id === 18 ? 32 : 14;
        notify('GO! Blaze through every golden gate!');
      } else {
        updateSave();
        notify('Got it! Now head to · ' + stages[stage]!.label);
      }
      return;
    }
    // Every final objective (pranks, secrets, tasks, deliveries) is an interactive action mini-game!
    startInteractiveTask(m);
    return;
  }

  const place = world.landmarks.find((p) => p.position.distanceTo(player.position) < 3.1);
  if (place?.name === 'Principal Office' && save.trouble) {
    save.trouble = 0;
    suspicion = 0;
    updateSave();
    sound(640, 0.14, 'triangle');
    notify('Hall pass stamped! Trouble stars cleared!');
    return;
  }
  if (place?.name === 'Basketball Court' || place?.name === 'Football Ground') {
    const replay = missions[place.name === 'Basketball Court' ? 5 : 38]!;
    if (save.completed.includes(replay.id) && player.position.distanceTo(place.position) < 2.5) {
      beginShot(replay);
      return;
    }
  }
  const practiceTask =
    place &&
    missions.find(
      (m) =>
        m.target === place.name &&
        save.completed.includes(m.id) &&
        !isRace(m.id) &&
        !isShot(m.id) &&
        m.kind !== 'reach' &&
        m.kind !== 'chase',
    );
  if (practiceTask) {
    startInteractiveTask(practiceTask, true);
    return;
  }
  const buddy = npcs.find((n) => n.actor.position.distanceTo(player.position) < 3.1);
  if (buddy) {
    triggerEmote();
    buddy.react = 1.0;
    const quips = [
      `Hey ${save.playerName}! Did you hear about the fountain bubble prank?`,
      'Watch out for the Red-Cap Prefect — he spots pranks fast!',
      'Try tossing a paper plane (F) to bonk the Prefect!',
      'Jump on the pink bounce pads around the courtyard!',
    ];
    notify(quips[Math.floor(Math.random() * quips.length)]!);
    return;
  }
  notify(
    m ? stages[stage]!.label + ' · Follow the gold compass arrow!' : 'All quests done! Cause chaos in Free Play!',
  );
}

function beginShot(m: Mission) {
  practice = save.completed.includes(m.id);
  aim = 0;
  stopInput();
  if (m.id === 6) shotEnd.set(-27.74, 3.22, 8);
  else shotEnd.set(17, 1.4, 72);
  player.cameraYaw = Math.atan2(player.position.x - shotEnd.x, player.position.z - shotEnd.z);
  player.yaw = player.cameraYaw + Math.PI;
  player.cameraPitch = 0.1;
  wave = 0.75;
}

function updateActivity(dt: number) {
  const m = activeMission;
  if (aim >= 0) return;
  if (flight) {
    flight = Math.max(0, flight - dt);
    const t = 1 - flight;
    ball.position.lerpVectors(shotStart, shotEnd, t);
    ball.position.y += 4 * t * (1 - t) * (shotEnd.x < 0 ? 2.1 : 1.25);
    if (!flight) {
      ball.visible = false;
      sound(scored ? 840 : 155, 0.22, 'triangle', scored ? 1250 : 62);
      if (practice) {
        practice = false;
        if (scored) {
          celebrate('confetti', shotEnd);
          playJingle();
          addChaosCombo('SWISH!', 5);
        } else notify('Missed! Tap Action to shoot again.');
      } else if (scored && m) completeMission(m, 'confetti');
      else notify('Close! Tap Aim to try again.');
    }
    return;
  }
  if (!m) return;
  if (m.id === 64 && stage === 2) {
    broadcast = Math.max(0, broadcast - dt);
    if (!broadcast) {
      stage = 1;
      directionTimer = 0;
      updateSave();
      sound(330, 0.31, 'triangle', 110);
      notify('Broadcast missed! Reconnect the radio and try again.');
    }
  }
  if (chaseTimer) {
    chaseTimer = Math.max(0, chaseTimer - dt);
    grace -= dt;
    const prefect = npcs[0]!;
    if (
      grace <= 0 &&
      prefect.stun <= 0 &&
      prefect.actor.position.distanceTo(player.position) < 1.38 &&
      canSeePlayer(prefect.actor.position)
    ) {
      chaseTimer = 0;
      save.trouble = 0;
      sound(180, 0.2, 'sawtooth');
      notify('Tagged! Head back to the lockers to retry.');
    } else if (!chaseTimer) completeMission(m, 'confetti');
    return;
  }
  if (competitionTimer) {
    competitionTimer = Math.max(0, competitionTimer - dt);
    if (!competitionTimer) {
      stage = 0;
      directionTimer = 0;
      sound(200, 0.18, 'sawtooth');
      notify('Time up! Head back to the start to race again.');
    } else if (near()) {
      if (stage === stages.length - 1) completeMission(m, 'sparks');
      else {
        stage++;
        directionTimer = 0;
        sound(680 + stage * 55, 0.09, 'triangle');
        celebrate('sparks', player.position);
      }
    }
    return;
  }
  if (m.kind === 'reach' && player.grounded && near() && (![8, 42].includes(m.id) || player.crouching)) {
    completeMission(m, 'confetti');
  }
}

function doJump(): void {
  if (!player.grounded || aim >= 0 || flight) return;
  player.velocityY = player.skating ? 8.1 : 7.45;
  player.grounded = false;
  sound(player.skating ? 340 : 270, 0.09, 'triangle');
}

function toggleCrouch(): void {
  player.crouching = !player.crouching;
  if (player.crouching) player.skating = false;
  playerGroup.scale.y = player.crouching ? 0.76 : 1;
  document.querySelector('[data-action="crouch"]')?.classList.toggle('active', player.crouching);
  document.querySelector('#skate-btn')?.classList.toggle('active', player.skating);
  notify(player.crouching ? 'Sneak mode ON — crouch by lockers or bushes to hide!' : 'Back on your feet!');
}

function toggleSkate(): void {
  if (!save.gear.includes(5)) {
    notify('Buy the Turbo Skateboard in the Bag & Shop first!');
    return;
  }
  player.skating = !player.skating;
  if (player.skating) {
    player.crouching = false;
    playerGroup.scale.y = 1;
    document.querySelector('[data-action="crouch"]')?.classList.remove('active');
  }
  document.querySelector('#skate-btn')?.classList.toggle('active', player.skating);
  sound(player.skating ? 540 : 320, 0.1, 'triangle');
  notify(player.skating ? '🛹 Turbo Skateboard ON! Shred the campus!' : 'Skateboard stowed.');
}

function triggerEmote(): void {
  wave = 1.1;
  sound(740, 0.16, 'sine');
  notify('You give the campus a big confident wave!');
}

function touchMovement(event: PointerEvent): void {
  if (joystickPointer !== event.pointerId) return;
  const dx = event.clientX - joyOrigin.x;
  const dy = event.clientY - joyOrigin.y;
  const length = Math.max(1, Math.hypot(dx, dy));
  const radius = (document.querySelector('#joystick')?.getBoundingClientRect().width || 110) * 0.38;
  const strength = THREE.MathUtils.clamp((length / radius - 0.09) / 0.91, 0, 1);
  joyAxis = { x: (dx / length) * strength, y: (dy / length) * strength };
  const knob = document.querySelector<HTMLDivElement>('#joy-knob');
  if (knob) knob.style.transform = `translate(${joyAxis.x * 32}px, ${joyAxis.y * 32}px)`;
}

function drawMinimap(id = 'minimap', size = 176) {
  const ctx = document.querySelector<HTMLCanvasElement>('#' + id)?.getContext('2d');
  if (!ctx) return;
  const big = id === 'large-map',
    zoom = size / (big ? 205 : 66),
    p = player.position;
  ctx.save();
  ctx.fillStyle = '#8ad66c';
  ctx.fillRect(0, 0, size, size);
  ctx.translate(size / 2, size / 2);
  ctx.scale(zoom, zoom);
  ctx.translate(big ? 0 : -p.x, big ? -2 : -p.z);
  ctx.fillStyle = '#feebc8';
  ctx.fillRect(-5, -16, 10, 79);
  ctx.fillRect(-58, -4, 116, 8);
  ctx.fillRect(-25, -14, 50, 6);
  ctx.fillStyle = '#76879c';
  ctx.fillRect(-39, 25, 78, 4);
  ctx.fillStyle = '#37a471';
  ctx.fillRect(-19, 59, 38, 26);
  ctx.fillStyle = '#42a8e0';
  ctx.fillRect(-41, 4, 14, 8);
  const dot = (x: number, z: number, r: number, c: string) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x, z, r, 0, Math.PI * 2);
    ctx.fill();
  };
  dot(0, 43, 3.55, '#42a8e0');
  ctx.fillStyle = '#db7350';
  ctx.fillRect(-25, -40, 50, 24);
  ctx.fillStyle = '#6657aa';
  ctx.fillRect(-30, -74, 60, 24);
  ctx.fillStyle = '#ffebbb';
  ctx.fillRect(-3, -50, 6, 34);
  ctx.fillRect(-30, -57, 60, 6);
  ctx.fillRect(-25, -22, 50, 6);
  for (let i = -2; i <= 2; i++) {
    ctx.fillRect(i * 12 - 1.8, -66, 3.6, 11);
    ctx.fillRect(i * 9.5 - 1.8, -30, 3.6, 11);
  }
  dot(0, -82, 3.3, '#258bd6');
  if (onSecond() && !big) {
    ctx.fillStyle = '#25315b';
    ctx.fillRect(-25, -34.4, 50, 16.1);
    ctx.fillStyle = '#ffdf96';
    ctx.fillRect(-24, -22.5, 48, 4.1);
    for (let i = 0; i < rooms.length; i++) {
      ctx.fillStyle = ['#ec6d83', '#c782fc', '#47b5e8', '#62dbbc', '#f7bc42'][i]!;
      ctx.fillRect(roomX(i) - 4, -33.5, 8, 11);
    }
    ctx.fillStyle = '#ffe6af';
    ctx.fillRect(19, -18.6, 3.4, 10.2);
    dot(guard.x, -20.7, 1.83, '#cf1453');
  }
  if (big) {
    ctx.fillStyle = '#12294d';
    ctx.font = 'bold 7px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('NORTH WING', 0, -76);
    ctx.fillText('SCHOOL', 0, -42);
  }
  ctx.fillStyle = '#db7350';
  for (const x of [-41, 27]) for (const z of [-28, -4, 13]) ctx.fillRect(x, z, 14, z === -28 ? 13 : 9);
  for (const pad of world.bouncePads) dot(pad.position.x, pad.position.z, 1.4, '#ff4d79');
  if (!onSecond() || big)
    for (const npc of npcs)
      dot(
        npc.actor.position.x,
        npc.actor.position.z,
        npc === npcs[0] ? 1.8 : 1.25,
        npc === npcs[0] ? '#e62242' : '#fff',
      );
  const target = stages[stage]?.at;
  if (target && !chaseTimer) {
    ctx.strokeStyle = '#8c551a';
    ctx.lineWidth = 1;
    ctx.setLineDash([1.2, 1.2]);
    ctx.beginPath();
    ctx.moveTo(p.x, p.z);
    ctx.lineTo(route.x, route.z);
    ctx.stroke();
    dot(target.x, target.z, 3.1, '#7f4307');
    dot(target.x, target.z, 2.3, '#ffde36');
  }
  ctx.translate(p.x, p.z);
  ctx.rotate(-player.cameraYaw);
  ctx.fillStyle = '#184a99';
  ctx.beginPath();
  ctx.moveTo(0, -4.2);
  ctx.lineTo(2.9, 3.1);
  ctx.lineTo(0, 2);
  ctx.lineTo(-2.9, 3.1);
  ctx.closePath();
  ctx.fill();
  ctx.setLineDash([]);
  ctx.lineWidth = 0.7;
  ctx.strokeStyle = 'white';
  ctx.stroke();
  ctx.restore();
}

function drawLargeMap() {
  drawMinimap('large-map', 320);
}

function previewCampus() {
  world.upper.interior.visible = false;
  camera.fov = 49;
  camera.updateProjectionMatrix();
  camera.position.set(1, 1.37, 9.6);
  camera.lookAt(-2.8, 4.41, -16);
  playerGroup.position.set(camera.aspect < 1 ? 0.44 : 1 + camera.aspect * 1.22 - 0.65, 0.15, 5.04);
  playerGroup.visible = true;
  playerGroup.rotation.y = -0.52;
  playerGroup.scale.y = 1;
  pose(playerGroup, 0, 0);
  missionMarker.visible = false;
  sparkle.visible = false;
  ball.visible = false;
}

function populateMenu() {
  renderMenu();
  previewCampus();
  startMusic(true);
}

function handleAction(action: string): void {
  if (action === 'intro') {
    const wasMenu = menuOpen;
    closeModal();
    if (wasMenu) {
      menuOpen = false;
      renderHud();
    } else if (pauseOpen) enterGame();
    playScene(opening, () => {
      if (wasMenu) populateMenu();
      else renderPause();
    });
    return;
  }
  if (action === 'bell') {
    const pending = episodes.find((e) => !save.completed.includes(e.id));
    if (!pending) {
      enterGame();
      playScene(revealShots(episodes[5]!), populateMenu);
      return;
    }
    if (activeMission?.id !== pending.id) pin(missions[pending.id - 1]!);
    missionFilter = 'bell';
    enterGame();
    const first = !save.introSeen;
    save.introSeen = true;
    updateSave();
    if (first)
      playScene(opening, () => notify(onSecond() ? pending.title : 'Follow the gold arrow to the east stairs.'));
    else notify('2F · ' + pending.title + ' · ' + stages[stage]!.label);
    return;
  }
  if (action === 'play' || action === 'resume') {
    enterGame();
    if (action === 'play' && !save.introSeen) {
      save.introSeen = true;
      updateSave();
      playScene(opening, () => notify('Tap Quests → 2F Story to investigate the missing bell.'));
    }
    return;
  }
  if (action === 'pause') {
    renderPause();
    return;
  }
  if (action === 'menu') {
    updateSave();
    populateMenu();
    return;
  }
  if (action === 'close-modal') {
    closeModal();
    return;
  }
  if (action === 'character') {
    openCharacter();
    return;
  }
  if (action === 'save-character') {
    save.outfit = pendingOutfit;
    const input = document.querySelector<HTMLInputElement>('#name-input');
    if (input?.value.trim()) save.playerName = input.value.trim().slice(0, 18);
    updateSave();
    world.scene.remove(playerGroup);
    playerGroup.traverse((obj) => {
      if (obj instanceof THREE.Mesh) obj.geometry.dispose();
    });
    playerGroup = createStudent(save.outfit);
    world.scene.add(playerGroup);
    viewportResize();
    closeModal();
    notify(`Looking sharp, ${save.playerName}!`);
    return;
  }
  if (action === 'settings') {
    openSettings();
    return;
  }
  if (action === 'achievements') {
    openAchievements();
    return;
  }
  if (action === 'credits') {
    openCredits();
    return;
  }
  if (action === 'missions') {
    openMissions();
    return;
  }
  if (action === 'track-mission') {
    closeModal();
    return;
  }
  if (action === 'inventory') {
    openInventory();
    return;
  }
  if (action === 'map') {
    openMap();
    return;
  }
  if (action === 'interact') {
    doAction();
    return;
  }
  if (action === 'jump') {
    doJump();
    return;
  }
  if (action === 'toss') {
    throwPaperPlane();
    return;
  }
  if (action === 'skate') {
    toggleSkate();
    return;
  }
  if (action === 'sprint') {
    sprintHeld = !sprintHeld;
    document.querySelector('[data-action="sprint"]')?.classList.toggle('active', sprintHeld);
    return;
  }
  if (action === 'crouch') {
    toggleCrouch();
    return;
  }
  if (action === 'emote') {
    triggerEmote();
    return;
  }
}

overlay.addEventListener('click', (event) => {
  if (movie) return;
  const target = event.target as HTMLElement;
  const actionElement = target.closest<HTMLElement>('[data-action]');
  // Bug fix: prevent Android WebView double-firing control buttons on touch + synthetic click.
  if (target.closest('.control-button') && performance.now() - lastTouchActionAt < 450) return;
  const action = actionElement?.dataset.action;
  if (action) {
    if (!soundContext && menuOpen) sound(587.33, 0.08, 'triangle');
    if (soundContext && musicTimer === 0) startMusic(menuOpen);
    handleAction(action);
  }
  const filterBtn = target.closest<HTMLElement>('[data-filter]');
  if (filterBtn?.dataset.filter) {
    missionFilter = filterBtn.dataset.filter as MissionFilter;
    openMissions();
    return;
  }
  const gearButton = target.closest<HTMLElement>('[data-gear]');
  if (gearButton && buyGear(save, Number(gearButton.dataset.gear))) {
    updateSave();
    syncTopCoins();
    sound(760, 0.14, 'triangle');
    if (!menuOpen && !pauseOpen) renderHud();
    openInventory();
    return;
  }
  const outfitElement = target.closest<HTMLElement>('[data-outfit]');
  if (outfitElement?.dataset.outfit) {
    pendingOutfit = Number(outfitElement.dataset.outfit);
    document.querySelectorAll('.outfit-swatch').forEach((swatch) => swatch.classList.remove('selected'));
    outfitElement.classList.add('selected');
    const preview = document.querySelector<HTMLElement>('.preview-person');
    if (preview) preview.className = `preview-person outfit-${pendingOutfit}`;
  }
  const missionElement = target.closest<HTMLElement>('[data-mission]');
  if (missionElement?.dataset.mission) {
    const mission = missions.find(({ id }) => id === Number(missionElement.dataset.mission));
    if (mission) setMission(mission);
  }
});

overlay.addEventListener('input', (event) => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement)) return;
  if (target.id === 'graphics') {
    save.settings.graphics = presets[Number(target.value)]!;
    if (target.nextElementSibling) target.nextElementSibling.textContent = save.settings.graphics;
    budget = new FrameBudget();
    viewportResize();
    updateSave();
  } else if (target.id === 'sensitivity') {
    save.settings.sensitivity = Number(target.value);
    const label = document.querySelector('#sensitivity-value');
    if (label) label.textContent = `${save.settings.sensitivity.toFixed(1)}×`;
    updateSave();
  } else if (target.id === 'music-volume') {
    save.settings.music = Number(target.value);
    if (target.nextElementSibling) target.nextElementSibling.textContent = `${save.settings.music}%`;
    startMusic(musicInMenu);
    updateSave();
  } else if (target.id === 'effects-volume') {
    save.settings.effects = Number(target.value);
    if (target.nextElementSibling) target.nextElementSibling.textContent = `${save.settings.effects}%`;
    updateSave();
  } else if (target.id === 'control-scale') {
    save.settings.controlScale = Number(target.value);
    applyControlSettings();
    if (target.nextElementSibling)
      target.nextElementSibling.textContent = `${Math.round(save.settings.controlScale * 100)}%`;
    updateSave();
  } else if (target.id === 'joystick-offset') {
    save.settings.joystickOffsetX = Number(target.value);
    applyControlSettings();
    if (target.nextElementSibling) target.nextElementSibling.textContent = `${save.settings.joystickOffsetX}px`;
    updateSave();
  } else if (target.id === 'buttons-offset') {
    save.settings.buttonsOffsetX = Number(target.value);
    applyControlSettings();
    if (target.nextElementSibling) target.nextElementSibling.textContent = `${save.settings.buttonsOffsetX}px`;
    updateSave();
  } else if (target.id === 'controls-height') {
    save.settings.controlsOffsetY = Number(target.value);
    applyControlSettings();
    if (target.nextElementSibling) target.nextElementSibling.textContent = `${save.settings.controlsOffsetY}px`;
    updateSave();
  }
});

overlay.addEventListener('pointerdown', (event) => {
  const target = event.target as HTMLElement;
  if (menuOpen || pauseOpen || overlayModal || movie) return;
  const control = target.closest<HTMLElement>('.control-button');
  if (control && event.pointerType === 'touch') {
    event.preventDefault();
    lastTouchActionAt = performance.now();
    handleAction(control.dataset.action!);
    return;
  }
  const joyEl = target.closest('#joystick');
  if (joyEl && joystickPointer === null) {
    event.preventDefault();
    joystickPointer = event.pointerId;
    const rect = joyEl.getBoundingClientRect();
    joyOrigin = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    // Bug fix: capture on overlay so lostpointercapture always cleans up joystick state.
    overlay.setPointerCapture(event.pointerId);
    touchMovement(event);
    return;
  }
  if (aim >= 0 && !swipe && !target.closest('button, input, #joystick')) {
    event.preventDefault();
    overlay.setPointerCapture(event.pointerId);
    swipe = { id: event.pointerId, x: event.clientX, y: event.clientY };
    return;
  }
  if (!cameraDragging && !target.closest('button, input, select, #joystick') && aim < 0 && !flight) {
    overlay.setPointerCapture(event.pointerId);
    cameraDragging = { x: event.clientX, y: event.clientY, id: event.pointerId };
  }
});

overlay.addEventListener('pointermove', (event) => {
  if (swipe?.id === event.pointerId) {
    const line = document.getElementById('flick-line')!;
    const dx = event.clientX - swipe.x,
      dy = event.clientY - swipe.y;
    line.hidden = false;
    line.style.cssText =
      'left:' +
      swipe.x +
      'px;top:' +
      swipe.y +
      'px;width:' +
      Math.hypot(dx, dy) +
      'px;transform:rotate(' +
      Math.atan2(dy, dx) +
      'rad)';
    return;
  }
  if (joystickPointer === event.pointerId) {
    touchMovement(event);
  } else if (cameraDragging?.id === event.pointerId) {
    const dx = event.clientX - cameraDragging.x;
    const dy = event.clientY - cameraDragging.y;
    player.cameraYaw -= dx * 0.006 * save.settings.sensitivity;
    player.cameraPitch = THREE.MathUtils.clamp(
      player.cameraPitch + dy * 0.0035 * save.settings.sensitivity,
      -0.12,
      0.85,
    );
    cameraDragging = { x: event.clientX, y: event.clientY, id: event.pointerId };
  }
});

function clearSwipe() {
  swipe = null;
  const line = document.getElementById('flick-line');
  if (line) line.hidden = true;
}
function stopPointer(event: PointerEvent): void {
  if (swipe?.id === event.pointerId) {
    if (event.type === 'pointerup' && aim >= 0) releaseShot(event.clientX - swipe.x, swipe.y - event.clientY);
    clearSwipe();
  }
  if (joystickPointer === event.pointerId) {
    joystickPointer = null;
    joyAxis = { x: 0, y: 0 };
    const knob = document.querySelector<HTMLDivElement>('#joy-knob');
    if (knob) knob.style.transform = 'translate(0, 0)';
  }
  if (cameraDragging?.id === event.pointerId) cameraDragging = null;
}
overlay.addEventListener('pointerup', stopPointer);
overlay.addEventListener('pointercancel', stopPointer);
overlay.addEventListener('lostpointercapture', stopPointer);

function stopInput() {
  clearSwipe();
  keys.clear();
  joystickPointer = null;
  cameraDragging = null;
  joyAxis = { x: 0, y: 0 };
  sprintHeld = false;
  horizontalVelocity.set(0, 0, 0);
  const knob = document.getElementById('joy-knob');
  if (knob) knob.style.transform = '';
  document.querySelector('[data-action="sprint"]')?.classList.remove('active');
}

function back() {
  if (movie) {
    movie.finish();
    return;
  }
  if (overlayModal) closeModal();
  else if (aim >= 0 && !pauseOpen && !menuOpen) {
    aim = -1;
    stopInput();
  } else if (pauseOpen) enterGame();
  else if (!menuOpen) renderPause();
}

window.addEventListener('keydown', (e) => {
  if (e.repeat || e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
  const key = e.key.toLowerCase();
  if (movie) {
    e.preventDefault();
    if (key === 'escape' || key === 'p') movie.finish();
    else if (key === ' ' || key === 'enter') movie.advance();
    return;
  }
  if (key === 'escape' || key === 'p') {
    back();
    return;
  }
  if (menuOpen || pauseOpen || overlayModal || movie) return;
  if (aim >= 0 && ['arrowup', 'arrowleft', 'arrowright'].includes(key)) {
    e.preventDefault();
    releaseShot((key === 'arrowup' ? 0 : key === 'arrowleft' ? -0.13 : 0.13) * innerHeight, innerHeight * 0.25);
    return;
  }
  keys.add(key);
  if (key === 'e') doAction();
  if (key === 'c') toggleCrouch();
  if (key === 'f') throwPaperPlane();
  if (key === 'r') toggleSkate();
  if (key === 'm') openMap();
  if (key === ' ') {
    e.preventDefault();
    doJump();
  }
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
window.addEventListener('blur', stopInput);
void App.addListener('backButton', back).catch(() => {});

let budget = new FrameBudget(),
  redraw = true,
  quality = 1,
  shadowTime = 0,
  menuTime = 0,
  hudTime = 0;
const matte = new THREE.MeshLambertMaterial({ vertexColors: true });
const resolution = () => renderer.domElement.width + ' × ' + renderer.domElement.height;
function resizeBuffer() {
  const w = Math.max(1, innerWidth),
    h = Math.max(1, innerHeight);
  const ratio = pixelRatio(w, h, devicePixelRatio || 1, quality, budget.scale);
  renderer.setDrawingBufferSize(w, h, ratio);
  const label = document.getElementById('resolution');
  if (label) label.textContent = resolution();
  redraw = true;
}
const viewportResize = () => {
  camera.aspect = innerWidth / Math.max(1, innerHeight);
  camera.updateProjectionMatrix();
  quality = qualityIndex(save.settings.graphics);
  resizeBuffer();
  world.petals.count = [0, 14, 26, 36][quality]!;
  renderer.shadowMap.enabled = quality > 0;
  renderer.shadowMap.autoUpdate = false;
  const shadow = world.sun.shadow;
  const dimension = [512, 1024, 1536, 2048][quality]!;
  if (shadow.mapSize.width !== dimension) {
    shadow.map?.dispose();
    shadow.map = null;
    shadow.mapSize.set(dimension, dimension);
  }
  if (quality < 2) world.sun.position.set(32, 52, 28);
  world.scene.traverse((part) => {
    if (part instanceof THREE.Mesh && (part.material === paint || part.material === matte))
      part.material = quality < 2 ? matte : paint;
  });
  for (const group of [playerGroup, npcContainer, ...world.playBalls.map((pb) => pb.mesh)])
    group.traverse((part) => {
      if (part instanceof THREE.Mesh && !part.material.transparent) part.castShadow = quality >= 2;
    });
  renderer.shadowMap.needsUpdate = true;
  if (menuOpen && !movie) previewCampus();
};
window.addEventListener('resize', viewportResize);
document.addEventListener('contextmenu', (event) => event.preventDefault());

function updateWorldLife(dt: number, elapsed: number) {
  // Drifting clouds
  world.clouds.rotation.y += dt * 0.008;

  // Live bell-tower clock hands
  const hourAngle = -((dayClock % 12) / 12) * Math.PI * 2;
  const minAngle = -((dayClock % 1) * Math.PI * 2);
  world.clockHourHand.rotation.z = hourAngle;
  world.clockMinuteHand.rotation.z = minAngle;

  // Orbiting sun / moon orb
  const sunAngle = ((dayClock - 6) / 12) * Math.PI;
  const sunHeight = Math.sin(sunAngle);
  world.sunOrb.position.set(Math.cos(sunAngle) * 84, Math.max(12, Math.abs(sunHeight) * 86), -70);
  (world.sunOrb.material as THREE.MeshBasicMaterial).color.setHex(sunHeight >= 0 ? 0xfff2a6 : 0xcde3ff);
  if (sunHeight >= 0 && quality >= 2) {
    world.sun.position.set(Math.cos(sunAngle) * 44, Math.max(18, sunHeight * 56), 28);
  }

  // Animated fountain water ripples
  for (let i = 0; i < 3; i++) {
    const ring = world.waterRings.children[i]!;
    const s = 0.65 + ((elapsed * 0.65 + i * 0.33) % 1) * 1.1;
    ring.scale.set(s, s, 1);
  }
  const spout = world.waterRings.children[3];
  if (spout) spout.scale.y = 0.85 + Math.sin(elapsed * 6.5) * 0.18;

  // Swaying banners & rooftop flag
  for (const [i, flag] of world.flags.entries()) {
    flag.rotation.y = Math.sin(elapsed * 2.4 + i) * 0.18;
  }

  // Floating cherry blossom petals across campus
  for (let i = 0; i < world.petals.count; i++) {
    const px = Math.sin(i * 19.3 + elapsed * 0.25) * 42;
    const pz = Math.cos(i * 11.7 + elapsed * 0.2) * 52 + 12;
    const py = ((((i * 2.7 - elapsed * 0.9) % 11) + 11) % 11) + 0.3;
    petalDummy.position.set(px, py, pz);
    petalDummy.rotation.set(elapsed + i, elapsed * 1.4 + i, elapsed * 0.8);
    petalDummy.updateMatrix();
    world.petals.setMatrixAt(i, petalDummy.matrix);
  }
  world.petals.instanceMatrix.needsUpdate = true;

  // Bouncy spring pads!
  for (const pad of world.bouncePads) {
    const top = pad.mesh.getObjectByName('pad-top');
    if (top) top.position.y = 0.26 + Math.sin(elapsed * 4.2) * 0.025;
    if (player.grounded && player.position.distanceTo(pad.position) < pad.radius) {
      player.velocityY = 12.6;
      player.grounded = false;
      celebrate('bubbles', pad.position);
      sound(460, 0.18, 'triangle');
      window.setTimeout(() => sound(720, 0.14, 'triangle'), 70);
      notify('BOING! Super jump pad!');
    }
  }

  // Kickable playground balls!
  goalCooldown = Math.max(0, goalCooldown - dt);
  for (const pb of world.playBalls) {
    const bPos = pb.mesh.position;
    const dist = Math.hypot(bPos.x - player.position.x, bPos.z - player.position.z);
    if (dist < pb.radius + 0.65 && Math.abs(player.position.y - (bPos.y - pb.radius)) < 1.2) {
      const kx = (bPos.x - player.position.x) / (dist || 1);
      const kz = (bPos.z - player.position.z) / (dist || 1);
      const power = Math.max(6.5, player.speed * 1.9);
      pb.velocity.set(kx * power, 3.2, kz * power);
      sound(230, 0.08, 'sine');
    }
    pb.velocity.y -= dt * 16;
    bPos.addScaledVector(pb.velocity, dt);
    const groundY = floorHeight(bPos) + pb.radius;
    if (bPos.y < groundY) {
      bPos.y = groundY;
      pb.velocity.y = Math.abs(pb.velocity.y) > 1.2 ? -pb.velocity.y * 0.55 : 0;
      pb.velocity.x *= Math.exp(-dt * 2.2);
      pb.velocity.z *= Math.exp(-dt * 2.2);
    }
    pb.mesh.rotation.x += pb.velocity.z * dt * 1.4;
    pb.mesh.rotation.z -= pb.velocity.x * dt * 1.4;
    // Check free-roam football goal!
    if (goalCooldown <= 0 && Math.abs(bPos.x) > 16.5 && Math.abs(bPos.x) < 19.5 && bPos.z > 68 && bPos.z < 76) {
      goalCooldown = 3.5;
      pb.mesh.position.copy(pb.home);
      pb.velocity.set(0, 0, 0);
      celebrate('confetti', bPos);
      playJingle();
      addChaosCombo('GOOOAL!', 6);
    }
    if (Math.abs(bPos.x) > 56 || bPos.z < -55 || bPos.z > 95) {
      pb.mesh.position.copy(pb.home);
      pb.velocity.set(0, 0, 0);
    }
  }
}

function updateHud(dt: number) {
  dayClock = (dayClock + dt * 0.022) % 24;
  const hour = Math.floor(dayClock),
    minute = Math.floor((dayClock % 1) * 60);
  if (hour !== lastBellHour) {
    lastBellHour = hour;
    if (hour >= 8 && hour <= 15) sound(880, 0.3, 'triangle');
  }
  const light = THREE.MathUtils.clamp(Math.sin(((dayClock - 6) * Math.PI) / 12) * 1.45, 0.14, 1);
  const sunsetFactor = Math.max(0, 1 - Math.abs(light - 0.38) * 3.4);
  currentSky
    .copy(nightSky)
    .lerp(daylightSky, light)
    .lerp(sunsetSky, sunsetFactor * 0.42);
  world.scene.background = currentSky;
  if (world.scene.fog instanceof THREE.Fog) {
    world.scene.fog.color.copy(currentSky).lerp(fogTint, light * 0.44);
  }
  world.sun.intensity = 0.36 + light * 1.85;
  world.ambient.intensity = 0.85 + light * 0.85;
  // Nighttime glowing lamps & cozy lit school windows!
  const nightGlow = THREE.MathUtils.clamp((0.55 - light) * 2.4, 0, 1);
  world.lampBulbMat.emissiveIntensity = 0.2 + nightGlow * 2.2;
  world.windowGlassMat.emissiveIntensity = 0.05 + nightGlow * 1.25;

  const clockEl = document.getElementById('clock-label');
  if (clockEl) clockEl.textContent = String(hour).padStart(2, '0') + ':' + String(minute).padStart(2, '0');
  const staminaBar = document.getElementById('stamina-bar');
  if (staminaBar) staminaBar.style.width = player.stamina + '%';
  const starsEl = document.querySelector('.stars');
  if (starsEl) starsEl.textContent = save.trouble ? '★'.repeat(save.trouble) + '☆'.repeat(5 - save.trouble) : '';

  // Suspicion meter & combo decay
  const susWrap = document.getElementById('suspicion-meter');
  const susBar = document.getElementById('sus-bar');
  if (susWrap && susBar) {
    susWrap.hidden = suspicion <= 1 && !player.hiddenIn;
    susBar.style.width = Math.round(suspicion) + '%';
    susWrap.classList.toggle('hidden-safe', !!player.hiddenIn);
    const eye = susWrap.querySelector('span');
    if (eye) eye.textContent = player.hiddenIn ? '🥷' : '👀';
  }
  if (comboTimer > 0) {
    comboTimer = Math.max(0, comboTimer - dt);
    if (!comboTimer) {
      comboCount = 0;
      const badge = document.getElementById('combo-badge');
      if (badge) badge.hidden = true;
    }
  }

  const m = activeMission,
    target = stages[stage],
    p = player.position;
  const shot = aim >= 0 || flight > 0;

  const ready = near() && !competitionTimer && !chaseTimer && m?.kind !== 'reach';
  const action = document.getElementById('action-button');
  if (action) {
    action.classList.toggle('ready', ready || shot);
    const sm = action.querySelector('small');
    if (sm) sm.textContent = shot ? (flight ? '…' : 'Cancel') : ready ? target!.verb : 'Action';
  }

  const objective = document.getElementById('objective-copy');
  const compass = document.querySelector<HTMLElement>('.guidance');
  if (compass) compass.hidden = !target && !shot;
  missionMarker.visible = !!target && !shot && !chaseTimer;
  if (objective && compass) {
    if (shot) {
      objective.textContent = flight
        ? 'Shot in flight!'
        : shotEnd.x < 0
          ? 'Swipe straight up ↑'
          : 'Swipe diagonally ↖ or ↗';
      const bEl = document.getElementById('bearing');
      const dEl = document.getElementById('distance');
      if (bEl) bEl.textContent = shotEnd.x < 0 ? '↑' : '↗';
      if (bEl) bEl.style.transform = 'none';
      if (dEl) dEl.textContent = flight ? '' : 'Swipe to shoot!';
      compass.hidden = !!flight;
    } else if (target && m) {
      const dist = p.distanceTo(target.at);
      const sneak = [8, 42].includes(m.id);
      objective.textContent = chaseTimer
        ? 'Dodge the red-cap prefect!'
        : competitionTimer
          ? target.label
          : ready
            ? 'Tap ' + target.verb + ' · ' + target.label
            : (sneak ? 'Sneak · ' : '') + target.label;
      const story = episode(m.id);
      if (story) {
        const room = rooms[stage === 0 ? story.source : stage === 1 ? story.station : story.hide];
        let hint = !onSecond() ? 'East stairs ↑ 2F' : ready ? target.verb + ' · ' + target.label : room;
        if (stage === 2 && onSecond()) {
          hint = ready ? endings[story.id]!.hint : story.id === 63 ? 'Hall · Toss a plane' : room;
          if (ready && (story.id === 61 || story.id === 66) && player.crouching) hint = 'Tap ' + target.verb;
          if (ready && story.id === 62)
            hint = facingScreen(player.cameraYaw) ? 'Tap Photo' : 'Face the rabbit on screen';
          if (story.id === 64)
            hint = Math.ceil(broadcast) + 's · ' + (ready ? 'Tap Escape' : 'Run to Trophy Gallery');
        }
        objective.textContent = stage + 1 + '/3 · ' + hint;
      } else if (!onSecond() && target.at.y > 3 && !ready)
        objective.textContent = 'East stairs ↑ 2F · ' + target.label;
      else if (onSecond() && target.at.y < 3 && !ready) objective.textContent = 'East stairs ↓ · ' + target.label;
      if (directionTimer !== 0) directionTimer -= dt;
      if (
        directionTimer <= 0 &&
        !chaseTimer &&
        (directionTimer === 0 || player.speed > 0.05 || directionTimer <= -1)
      ) {
        route = guide(p, target.at);
        directionTimer = 0.18;
      }
      const dx = route.x - p.x,
        dz = route.z - p.z;
      const arrow = document.getElementById('bearing');
      const distEl = document.getElementById('distance');
      if (arrow) {
        arrow.textContent = chaseTimer ? '' : '➤';
        arrow.style.transform = 'rotate(' + (Math.atan2(dz, dx) + player.cameraYaw) + 'rad)';
      }
      if (distEl) {
        distEl.textContent = chaseTimer
          ? 'Tag · ' + chaseTimer.toFixed(1) + 's'
          : (competitionTimer ? competitionTimer.toFixed(1) + 's · ' : '') + Math.ceil(dist) + ' m';
      }
      missionMarker.position.copy(target.at);
      markerRing.position.y = 0.14;
      markerRing.scale.setScalar(1 + Math.sin(performance.now() * 0.006) * 0.08);
      markerArrow.position.y = 3.83 + Math.sin(performance.now() * 0.0045) * 0.22;
    } else {
      objective.textContent = 'Explore, skate, or toss paper planes!';
    }
  }
  mapTimer -= dt;
  if (mapTimer <= 0) {
    drawMinimap();
    mapTimer = 0.12;
  }
}

function canSeePlayer(from: THREE.Vector3) {
  scratchOrigin.copy(from);
  scratchOrigin.y += 1.4;
  scratchDir.copy(player.position).sub(from);
  const length = scratchDir.length();
  return length < 0.2 || clearance(scratchOrigin, scratchDir.normalize(), length, world.blockers) >= length - 0.01;
}
let pursuit = 0;
function updateNpcs(dt: number, elapsed: number) {
  pursuit -= dt;
  prefectHitCooldown = Math.max(0, prefectHitCooldown - dt);

  for (const [i, n] of npcs.entries()) {
    const pos = n.actor.position;
    if (n.stun > 0) {
      n.stun = Math.max(0, n.stun - dt);
      pose(n.actor, 0, 0, false, 0, { stunned: n.stun + elapsed });
      continue;
    }
    if (n.react > 0) {
      n.react = Math.max(0, n.react - dt);
    }
    if (i === 0 && activeMission?.id === 1 && !chaseTimer) {
      n.actor.visible = true;
      visionCone.visible = false;
      pose(n.actor, 0, 0, false, elapsed * 0.55, { idleTime: elapsed });
      continue;
    }

    const chase =
      !episode(activeMission?.id) &&
      i < outdoorCount &&
      !player.hiddenIn &&
      save.trouble >= 3 &&
      (n.mood === 'prefect' || save.trouble >= 5);

    // Prefect 3D Vision Cone & Suspicion detection!
    if (n.mood === 'prefect') {
      const showCone =
        !episode(activeMission?.id) &&
        (save.trouble >= 1 || activeMission?.kind === 'prank' || activeMission?.kind === 'reach');
      visionCone.visible = showCone;
      if (!showCone) suspicion = 0;
      if (showCone) {
        const toPlayerX = player.position.x - pos.x;
        const toPlayerZ = player.position.z - pos.z;
        const dist = Math.hypot(toPlayerX, toPlayerZ);
        const facingX = Math.sin(n.actor.rotation.y);
        const facingZ = Math.cos(n.actor.rotation.y);
        const dot = (toPlayerX * facingX + toPlayerZ * facingZ) / (dist || 1);
        const inSight =
          !player.hiddenIn &&
          dist < 9.5 &&
          dot > 0.68 &&
          Math.abs(player.position.y - pos.y) < 2 &&
          canSeePlayer(pos);
        if (inSight && (save.trouble >= 1 || activeMission?.kind === 'prank' || activeMission?.kind === 'reach')) {
          const sneakFactor = player.crouching ? (save.gear.includes(4) ? 0.35 : 0.55) : 1.0;
          suspicion = Math.min(100, suspicion + dt * 42 * sneakFactor);
          visionConeMat.color.setHex(0xff3d5a);
          visionConeMat.opacity = 0.34;
          if (suspicion >= 100 && !chaseTimer) {
            suspicion = 0;
            save.trouble = Math.min(5, Math.max(3, save.trouble + 1));
            sound(240, 0.18, 'sawtooth');
            notify('SPOTTED! Hide by lockers/bushes or bonk him with a paper plane!');
          }
        } else {
          visionConeMat.color.setHex(chase ? 0xff5a36 : 0xffd645);
          visionConeMat.opacity = 0.2;
          suspicion = Math.max(0, suspicion - dt * (player.hiddenIn ? 48 : 16));
        }
      }
    }

    n.pause = Math.max(0, n.pause - dt);
    if (chase) {
      if (pursuit <= 0) n.destination.copy(guide(pos, player.position));
    } else if (n.pause <= 0 && pos.distanceTo(n.destination) < 0.7) {
      const path = i >= outdoorCount ? world.wingWaypoints : npcWaypoints;
      n.node = (n.node + 1) % path.length;
      n.destination.copy(path[n.node]!);
      n.pause = 0.4 + Math.random() * 1.3;
    }
    const dx = n.destination.x - pos.x,
      dz = n.destination.z - pos.z,
      dist = Math.hypot(dx, dz);
    const moving = (chase || n.pause <= 0) && dist > 0.14;
    if (moving) {
      const step = Math.min(dist, dt * (chase ? 3.65 : n.speed));
      pos.x += (dx * step) / dist;
      pos.z += (dz * step) / dist;
      n.actor.rotation.y = Math.atan2(dx, dz);
      resolveCollision(pos, world.blockers, 0.37);
      // Bug fix: keep NPCs standing on stairs and raised courts instead of clipping through!
      pos.y = floorHeight(pos);
      n.phase += step * 2.85;
    }
    n.actor.visible = pos.distanceToSquared(player.position) < (save.settings.graphics === 'Low' ? 900 : 2800);
    if (n.actor.visible && (pos.distanceToSquared(player.position) < 400 || pursuit <= 0 || n.react > 0)) {
      pose(n.actor, n.phase, moving ? 0.72 : 0, n.react > 0.8, n.react > 0 ? elapsed : 0, {
        idleTime: elapsed + i,
      });
    }
    // Bug fix: cooldown prevents draining all trouble stars in 60ms!
    if (
      chase &&
      !chaseTimer &&
      prefectHitCooldown <= 0 &&
      pos.distanceTo(player.position) < 1.48 &&
      canSeePlayer(pos)
    ) {
      prefectHitCooldown = 2.8;
      save.trouble = Math.max(0, save.trouble - 1);
      sound(220, 0.14, 'sawtooth');
      notify('Prefect warning! One star cleared — run or hide!');
    }
  }
  if (pursuit <= 0) pursuit = 0.45;
}

function updateCamera(dt: number, snap = false) {
  const p = player.position;
  cameraTarget.set(p.x, p.y + (player.crouching ? 1.21 : 1.63), p.z);
  const shooting = aim >= 0 || flight > 0;
  const tilt = shooting ? 0.39 : player.cameraPitch;
  cameraDirection.set(
    Math.sin(player.cameraYaw) * Math.cos(tilt),
    Math.sin(tilt),
    Math.cos(player.cameraYaw) * Math.cos(tilt),
  );
  if (shooting) {
    cameraDirection.z += player.position.z > (shotEnd.x < 0 ? 8 : 72) ? -0.38 : 0.38;
    cameraDirection.normalize();
  }
  const wanted = clearance(cameraTarget, cameraDirection, shooting ? 5.6 : 6.55, world.blockers);
  boom = snap ? wanted : Math.min(wanted, boom + dt * 6);
  cameraPosition.copy(cameraTarget).addScaledVector(cameraDirection, boom);
  // Bug fix: clamp camera above ground height so it never clips under the floor.
  cameraPosition.y = Math.max(cameraPosition.y, floorHeight(cameraPosition) + 0.35);
  if (screenShake > 0) {
    screenShake = Math.max(0, screenShake - dt);
    const amp = screenShake * 0.42;
    cameraPosition.x += (Math.random() - 0.5) * amp;
    cameraPosition.y += (Math.random() - 0.5) * amp;
  }
  camera.position.copy(cameraPosition);
  if (shooting) {
    cameraTarget.x += shotEnd.x < 0 ? 2 : 3;
    cameraTarget.y += shotEnd.x < 0 ? 0.24 : 0.1;
  }
  camera.lookAt(cameraTarget);
  playerGroup.visible = boom > 2.38;
  const fov = 58 + Math.max(0, player.speed - 4) * 1.55;
  camera.fov = snap ? fov : THREE.MathUtils.damp(camera.fov, fov, 6, dt);
  camera.updateProjectionMatrix();
}

function updatePlayer(dt: number, elapsed: number) {
  const held = (a: string, b: string) => Number(keys.has(a) || keys.has(b));
  moveInput.set(
    held('d', 'arrowright') - held('a', 'arrowleft') + joyAxis.x,
    held('w', 'arrowup') - held('s', 'arrowdown') - joyAxis.y,
  );
  if (aim >= 0 || flight) moveInput.set(0, 0);
  if (moveInput.lengthSq() > 1) moveInput.normalize();
  if (player.stamina > 28) exhausted = false;
  const sprint =
    (sprintHeld || keys.has('shift')) && !player.crouching && !exhausted && moveInput.lengthSq() > 0.05;
  player.stamina = THREE.MathUtils.clamp(
    player.stamina + dt * (sprint ? (save.gear.includes(1) ? -10.5 : -15) : 15),
    0,
    100,
  );
  if (!player.stamina) exhausted = true;

  const sneakSpeed = save.gear.includes(4) ? 3.55 : 2.75;
  const skateSpeed = sprint ? 11.4 : 8.6;
  const runSpeed = save.gear.includes(0) ? 9.65 : 8.4;
  const moveSpeed = player.crouching ? sneakSpeed : player.skating ? skateSpeed : sprint ? runSpeed : 5.0;

  walkDirection.set(moveInput.x, 0, -moveInput.y).applyAxisAngle(up, player.cameraYaw).multiplyScalar(moveSpeed);
  const accel = player.skating ? (moveInput.lengthSq() ? 7.5 : 4.5) : moveInput.lengthSq() ? 14 : 22;
  horizontalVelocity.lerp(walkDirection, 1 - Math.exp(-dt * accel));
  const p = player.position;
  p.addScaledVector(horizontalVelocity, dt);
  resolveCollision(p, world.blockers, 0.43);
  const ground = floorHeight(p);
  if (p.y > ground + 0.3) player.grounded = false;
  if (!player.grounded) {
    player.velocityY -= dt * 19;
    p.y += player.velocityY * dt;
  }
  if (p.y <= ground || player.grounded) {
    p.y = ground;
    player.velocityY = 0;
    player.grounded = true;
  }
  player.speed = horizontalVelocity.length();
  if (moveInput.lengthSq() > 0.01) player.yaw = Math.atan2(walkDirection.x, walkDirection.z);
  const angle = player.yaw - playerGroup.rotation.y;
  playerGroup.rotation.y += Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - Math.exp(-dt * 16));
  playerGroup.position.copy(p);

  // Check if hiding in a Locker or Garden Bush while crouched!
  const hideSpot = player.crouching ? world.hideSpots.find((h) => h.position.distanceTo(p) < 2.15) : undefined;
  const wasHidden = player.hiddenIn;
  player.hiddenIn = hideSpot?.name ?? '';
  if (player.hiddenIn && !wasHidden) {
    sound(510, 0.09, 'sine');
    notify(`Hiding by ${player.hiddenIn}! Trouble cooling down...`);
  }
  if (player.hiddenIn && save.trouble > 0) {
    // Cooling off trouble stars while safely hidden
    if (Math.random() < dt * 0.35) {
      save.trouble = Math.max(0, save.trouble - 1);
      notify('Stay low... lost a trouble star!');
    }
  }

  wave = Math.max(0, wave - dt);
  walkCycle += dt * player.speed * 2;
  if (player.grounded && !player.crouching && player.speed > 1) {
    stepDistance += dt * player.speed;
    if (stepDistance > (player.skating ? 3 : 1.88)) {
      stepDistance = 0;
      const hard = p.z < -15 || Math.abs(p.x) < 5;
      sound(player.skating ? 155 : hard ? 110 : 82, player.skating ? 0.17 : 0.075, 'triangle', 48, 0.28);
    }
  }
  pose(playerGroup, walkCycle, Math.min(1, player.speed / 5), !player.grounded, wave, {
    skating: player.skating,
    crouching: player.crouching,
    idleTime: elapsed,
  });
  updateActivity(dt);
  updateCamera(dt);
}

function playScene(shots: Parameters<typeof direct>[0], after?: () => void) {
  if (movie || !shots.length) return;
  stopInput();
  missionMarker.visible = false;
  ball.visible = false;
  sparkle.visible = false;
  npcContainer.visible = false;
  movie = direct(shots, world, camera, overlay, playerGroup, sound, () => {
    movie = undefined;
    redraw = true;
    npcContainer.visible = true;
    ball.visible = flight > 0;
    sparkle.visible = burst > 0;
    stopInput();
    updateCamera(0, true);
    directionTimer = 0;
    updateDuty(0, performance.now() / 1000);
    updateHud(0);
    after?.();
  });
}

function updateDuty(dt: number, elapsed: number) {
  const u = world.upper,
    p = player.position;
  const inWing = onSecond();
  u.interior.visible = inWing || (p.x > 13 && p.x < 27 && p.z < -4 && p.z >= -18.5);
  const story = episode(activeMission?.id);
  const status = document.getElementById('patrol');
  if (status) status.hidden = !story || !inWing;
  if (!u.interior.visible) return;
  planeLure = Math.max(0, planeLure - dt);
  const caught = patrolTick(guard, dt, p.x, p.z, player.crouching, player.speed > 6, (story?.id ?? 61) - 61);
  u.pike.position.set(guard.x, 0.06, -20.7);
  u.pike.rotation.y = guard.distracted ? Math.PI : (guard.direction * Math.PI) / 2;
  pose(u.pike, elapsed * 7, guard.distracted ? 0 : 0.87, false, guard.distracted ? elapsed : 0, {
    idleTime: elapsed,
  });
  u.cone.visible = !!story && !guard.distracted;
  u.cone.position.set(guard.x, 0.086, -20.7);
  u.cone.rotation.z = guard.direction > 0 ? 0 : Math.PI;
  u.cone.material.color.setHex(guard.alert > 0.1 ? 0xff3552 : 0xffc437);
  u.silhouette.visible = story?.id === 62 && stage === 2;
  u.showProp(story && stage === 0 ? story.id - 61 : -1);
  if (story && stage === 0) {
    u.prop.position.set(roomX(story.source) - 1.23, 1.55 + Math.sin(elapsed * 3) * 0.13, -29.9);
    u.prop.rotation.set(0, Math.sin(elapsed * 1.8) * 0.6, 0);
  }
  if (!story || !inWing) return;
  if (status) {
    const label = guard.distracted
      ? 'Pike distracted · ' + Math.ceil(guard.distracted) + 's'
      : guard.alert > 0.05
        ? 'Spotted! Find cover'
        : p.z < -22.65
          ? 'Hidden from Pike'
          : planeLure > 0
            ? 'Plane · ' + Math.ceil(planeLure) + 's'
            : 'Pike on patrol';
    const text = status.querySelector('span')!;
    if (text.textContent !== label) text.textContent = label;
    status.querySelector('i')!.style.transform = 'scaleX(' + guard.alert + ')';
  }
  if (caught) {
    stopInput();
    guard = newPatrol();
    guard.grace = 4;
    player.position.set(20.65, 4.34, -20);
    player.velocityY = 0;
    player.grounded = true;
    player.cameraYaw = 0;
    playerGroup.position.copy(p);
    updateCamera(0, true);
    directionTimer = 0;
    updateSave();
    sound(400, 0.45, 'triangle', 90);
    notify('Pike caught you! Progress kept. Sneak or toss a plane.');
  }
}

function animate(timestamp?: number) {
  requestAnimationFrame(animate);
  timer.update(timestamp);
  if (document.hidden) return;
  const raw = Math.max(0, timer.getDelta());
  const frozen = pauseOpen || !!overlayModal;
  if (frozen && !redraw) return;
  menuTime += raw;
  if (menuOpen && !redraw && menuTime < 1 / 30) return;
  const dt = Math.min(menuOpen ? menuTime : raw, 0.1);
  menuTime = 0;
  if (!movie && !menuOpen && !frozen && !redraw && budget.sample(raw)) resizeBuffer();
  redraw = false;
  const elapsed = performance.now() / 1000;
  if (movie) {
    movie.draw(Math.min(raw, 0.25));
  } else if (menuOpen) {
    world.clouds.rotation.y += dt * 0.012;
    pose(playerGroup, 0, 0, false, Math.sin(elapsed * 1.6) > 0.65 ? elapsed * 0.32 : 0, { idleTime: elapsed });
  } else if (!pauseOpen && !overlayModal) {
    let left = dt;
    while (left > 0) {
      const step = Math.min(left, 1 / 45);
      updatePlayer(step, elapsed);
      updateNpcs(step, elapsed);
      left -= step;
    }
    updateDuty(dt, elapsed);
    updateWorldLife(dt, elapsed);
    updatePlanes(dt);
    updateTokens(elapsed);
    hudTime += dt;
    if (hudTime >= 1 / 20) {
      updateHud(hudTime);
      hudTime = 0;
    }
    particles(dt);
    lastAutoSave += dt;
    if (lastAutoSave >= 12) {
      lastAutoSave = 0;
      updateSave();
    }
  }
  world.skyDome.position.copy(camera.position);
  world.skyDome.material.uniforms.zenith!.value = world.scene.background;
  shadowTime += dt;
  if (quality >= 2 && shadowTime >= 1 / (quality === 2 ? 12 : 24)) {
    renderer.shadowMap.needsUpdate = true;
    shadowTime = 0;
  }
  renderer.render(world.scene, camera);
}

pin(
  missions.find((m) => m.id === save.pinned && !save.completed.includes(m.id) && canStart(m)) ?? nextMission(),
  true,
);
player.position.y = floorHeight(player.position);
resolveCollision(player.position, world.blockers, 0.43);
for (const id of save.completed) world.showReward(id);
populateMenu();
applyControlSettings();
viewportResize();
animate();

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    stopInput();
    updateSave();
    if (!menuOpen && !pauseOpen && !movie) {
      closeModal();
      renderPause();
    }
    void soundContext?.suspend();
  } else void soundContext?.resume();
});
