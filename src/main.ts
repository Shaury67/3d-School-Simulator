import * as THREE from 'three';
import { App } from '@capacitor/app';
import {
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
import { pose } from './game/student';
import { campusGuide, itinerary, aimValue, onTarget, isShot, isRace, type Stop } from './game/activities';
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
};

const gameRoot = document.querySelector<HTMLDivElement>('#game')!;
const overlay = document.querySelector<HTMLDivElement>('#overlay')!;
const world: SchoolWorld = createSchoolWorld();
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', alpha: false });
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
gameRoot.append(renderer.domElement);

const camera = new THREE.PerspectiveCamera(54, window.innerWidth / window.innerHeight, 0.1, 260);
const timer = new THREE.Timer();
const save: SaveData = loadSave();
const player = {
  position: new THREE.Vector3(save.location.x, save.upper ? 4.34 : 0.15, save.location.z),
  velocityY: 0,
  yaw: Math.PI,
  cameraYaw: 0,
  cameraPitch: 0.07,
  speed: 0,
  stamina: 100,
  crouching: false,
  grounded: true,
};
let activeMission: Mission | null = null;
let menuOpen = true;
let pauseOpen = false;
let gameStarted = save.completed.length > 0;
let pendingOutfit = save.outfit;
let cameraDragging: { x: number; y: number; id: number } | null = null;
let joystickPointer: number | null = null;
let joyOrigin = { x: 0, y: 0 };
let joyAxis = { x: 0, y: 0 };
let wave = 0,
  walkCycle = 0,
  boom = 6.4,
  grace = 0;
let stages: Stop[] = [],
  stage = 0,
  aim = -1,
  flight = 0,
  scored = false,
  exhausted = false;
let directionTimer = 0,
  route = new THREE.Vector3(),
  mapTimer = 0;
const guide = campusGuide(world.blockers);
const shotStart = new THREE.Vector3(),
  shotEnd = new THREE.Vector3();
const ball = new THREE.Mesh(
  new THREE.SphereGeometry(0.25, 14, 10),
  new THREE.MeshLambertMaterial({ color: 0xff721c }),
);
ball.visible = false;
world.scene.add(ball);
const sparkle = new THREE.InstancedMesh(
  new THREE.BoxGeometry(0.12, 0.21, 0.05),
  new THREE.MeshBasicMaterial(),
  46,
);
const spark = new THREE.Object3D(),
  burstAt = new THREE.Vector3();
let burst = 0;
sparkle.frustumCulled = false;
sparkle.visible = false;
for (let i = 0; i < sparkle.count; i++)
  sparkle.setColorAt(i, new THREE.Color([0xffbc23, 0xff3475, 0x49eddf, 0xffffff][i % 4]));
world.scene.add(sparkle);
function celebrate() {
  burst = 1;
  burstAt.copy(player.position);
  sparkle.visible = true;
}
function particles(dt: number) {
  if (!burst) return;
  burst = Math.max(0, burst - dt);
  const t = 1 - burst;
  for (let i = 0; i < sparkle.count; i++) {
    spark.position.copy(burstAt);
    spark.position.x += Math.sin(i * 17) * t * 3.2;
    spark.position.z += Math.cos(i * 17) * t * 3.2;
    spark.position.y += 1.3 + (5 + (i % 5)) * t - 8 * t * t;
    spark.rotation.set(t * 7, i + t * 12, t * 6 + i);
    spark.scale.setScalar(Math.min(1, burst * 4));
    spark.updateMatrix();
    sparkle.setMatrixAt(i, spark.matrix);
  }
  sparkle.instanceMatrix.needsUpdate = true;
  sparkle.visible = burst > 0;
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
const up = new THREE.Vector3(0, 1, 0);
const cameraTarget = new THREE.Vector3();
const cameraPosition = new THREE.Vector3();
const cameraDirection = new THREE.Vector3();
const walkDirection = new THREE.Vector3();
const horizontalVelocity = new THREE.Vector3();
const moveInput = new THREE.Vector2();
const daylightSky = new THREE.Color(0x63c4ff);
const nightSky = new THREE.Color(0x18223d);
const currentSky = new THREE.Color();
let playerGroup = createStudent(save.outfit);
playerGroup.position.copy(player.position);
world.scene.add(playerGroup);
const coinGeometry = new THREE.CylinderGeometry(0.36, 0.36, 0.12, 12);
coinGeometry.rotateX(Math.PI / 2);
const gold = new THREE.MeshLambertMaterial({ color: 0xffc313, emissive: 0x8a4100 });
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
function updateTokens(time: number) {
  for (const [i, token] of tokens.entries()) {
    if (!token.visible) continue;
    token.rotation.y = time * 2 + i;
    token.position.y = (i === 5 ? 5.9 : 1.1) + 0.15 * Math.sin(3 * time + i);
    if (token.position.distanceToSquared(player.position) < 3.1) {
      token.visible = false;
      save.tokens.push(i);
      save.coins += 10;
      sound(980);
      document.querySelector('.coin-pill')!.textContent = '● ' + save.coins;
      notify('Campus coin ' + save.tokens.length + ' / ' + tokens.length + ' · +10 coins');
      updateSave();
    }
  }
}
const missionMarker = new THREE.Group();
const markerRing = new THREE.Mesh(
  new THREE.TorusGeometry(0.7, 0.11, 8, 24),
  new THREE.MeshBasicMaterial({ color: 0xffcc22 }),
);
markerRing.rotation.x = Math.PI / 2;
const markerArrow = new THREE.Mesh(
  new THREE.ConeGeometry(0.38, 0.8, 8),
  new THREE.MeshBasicMaterial({ color: 0xffcc22 }),
);
markerArrow.position.y = 2.95;
markerArrow.rotation.z = Math.PI;
missionMarker.add(markerRing, markerArrow);
world.scene.add(missionMarker);

const npcWaypoints = world.npcWaypoints;
const npcs: Npc[] = [];
const npcContainer = new THREE.Group();
world.scene.add(npcContainer);
const wantedNpcCount = 9;
for (let index = 0; index < wantedNpcCount; index++) {
  const npc = createStudent((index + 1) % 5, 0.91 + (index % 3) * 0.04, index + 1);
  const start = npcWaypoints[index]!.clone();
  npc.position.copy(start);
  npcContainer.add(npc);
  npcs.push({
    actor: npc,
    destination: start.clone(),
    node: index,
    speed: 1.05 + Math.random() * 0.7,
    mood: index === 0 ? 'prefect' : (['friendly', 'curious', 'silly'] as const)[index % 3]!,
    pause: Math.random() * 2.5,
    phase: Math.random() * Math.PI * 2,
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
  notificationTimer = window.setTimeout(() => status.classList.remove('visible'), 2600);
}

function sound(frequency: number, duration = 0.12, type: OscillatorType = 'sine'): void {
  if (save.settings.effects <= 0) return;
  try {
    soundContext ??= new AudioContext();
    if (soundContext.state === 'suspended') void soundContext.resume();
    const oscillator = soundContext.createOscillator();
    const gain = soundContext.createGain();
    const now = soundContext.currentTime;
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    gain.gain.setValueAtTime(Math.max(0.001, save.settings.effects / 100) * 0.08, now);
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
    if (!soundContext || save.settings.music <= 0) return;
    const oscillator = soundContext.createOscillator();
    const gain = soundContext.createGain();
    const now = soundContext.currentTime;
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(sequence[musicIndex % sequence.length]!, now);
    gain.gain.setValueAtTime(Math.max(0.001, save.settings.music / 100) * 0.025, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
    oscillator.connect(gain);
    gain.connect(soundContext.destination);
    oscillator.start(now);
    oscillator.stop(now + 0.48);
    musicIndex++;
  };
  playNote();
  musicTimer = window.setInterval(playNote, 540);
}

function playJingle(): void {
  sound(523.25, 0.11);
  window.setTimeout(() => sound(659.25, 0.12), 100);
  window.setTimeout(() => sound(783.99, 0.2), 205);
}

function makeModal(title: string, content: string, className = ''): void {
  stopInput();
  overlayModal = title;
  const modal = document.querySelector<HTMLDivElement>('#modal');
  if (!modal) return;
  modal.innerHTML = `<section class="modal-card ${className}"><button class="close-button" data-action="close-modal" aria-label="Close">×</button><p class="eyebrow">WILLOW CREEK HIGH</p><h2>${title}</h2>${content}</section>`;
  modal.classList.add('shown');
}

function closeModal(): void {
  overlayModal = null;
  document.querySelector('#modal')?.classList.remove('shown');
}

function renderMenu() {
  overlay.innerHTML = `
 <div class="title-screen">
   <div class="title-lockup">
    <h1 aria-label="School Simulator 3D"><b>SCHOOL</b><span>SIMULATOR</span><em>3D</em></h1>
    <button class="start" data-action="play"><i></i>${gameStarted || save.completed.length ? 'Continue' : 'Play'}</button>
    <div class="menu-tools">
     <button data-action="character">Character</button><button data-action="achievements">Awards</button>
    </div>
   </div>
   <div class="corners"><button data-action="settings" aria-label="Settings">⚙</button><button data-action="credits" aria-label="Credits">i</button></div>
 </div><div id="modal"></div><div id="toast" role="status"></div>`;
  menuOpen = true;
  pauseOpen = false;
  overlayModal = null;
}

function renderHud(): void {
  const rank = rankForLevel(currentLevel());
  const requirement = xpToNextLevel(currentLevel());
  const progress = Math.min(100, (xpIntoLevel() / requirement) * 100);
  overlay.innerHTML = `
    <header class="hud-top">
      <div class="rank-pill"><span>LV ${currentLevel()}</span><strong>${esc(rank)}</strong><div class="xp-track"><i style="width:${currentLevel() === 100 ? 100 : progress}%"></i></div></div>
      <div class="hud-top-right"><span class="coin-pill">● ${save.coins}</span><button class="icon-button" data-action="pause" aria-label="Pause"><i></i></button></div>
    </header>
    <button class="objective-card" data-action="missions" aria-label="Missions">
      <small>${activeMission ? 'MISSION ' + activeMission.id : 'FREE PLAY'}</small><strong>${esc(activeMission?.title ?? 'Campus legend')}</strong><p id="objective-copy"></p>
    </button>
    <div class="trouble-panel"><span class="stars"></span></div>
    <button class="minimap" data-action="map" aria-label="Map"><canvas id="minimap" width="176" height="176"></canvas><span>N</span></button>
    <div class="guidance"><b id="bearing">➤</b><span id="distance"></span></div>
    <div id="timing" hidden><i></i><b></b></div>
    <div class="status-bottom"><div class="stamina-block"><div class="stamina-track"><i id="stamina-bar"></i></div></div><span id="clock-label"></span></div>
    <div class="controls">
      <div class="joystick" id="joystick"><div class="joy-base"></div><div class="joy-knob" id="joy-knob"></div></div>
      <div class="right-controls">
        <button class="control-button small-control" data-action="crouch"><span>⌄</span><small>Crouch</small></button>
        <button class="control-button small-control" data-action="sprint"><span>»</span><small>Sprint</small></button>
        <button class="control-button" data-action="jump"><span>↑</span><small>Jump</small></button>
        <button class="control-button action-control" id="action-button" data-action="interact"><span>✦</span><small>Action</small></button>
      </div>
    </div>
    <nav class="bottom-nav"><button data-action="missions">Missions</button><button data-action="inventory">Bag</button><button data-action="emote">Wave</button></nav>
    <div id="modal"></div><div id="toast" role="status"></div>`;
  menuOpen = false;
  pauseOpen = false;
  overlayModal = null;
  mapTimer = 0;
  directionTimer = 0;
  document.querySelector('[data-action="crouch"]')?.classList.toggle('active', player.crouching);
  document.querySelector('[data-action="sprint"]')?.classList.toggle('active', sprintHeld);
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
    <div class="pause-screen"><div class="pause-card"><p class="eyebrow">WILLOW CREEK HIGH</p><h1>Paused</h1><p>Your school day is paused.</p>
      <button class="button button-primary" data-action="resume">▶ &nbsp; BACK TO SCHOOL</button>
      <button class="button button-soft" data-action="missions">☷ &nbsp; MISSIONS</button>
      <button class="button button-soft" data-action="settings">⚙ &nbsp; SETTINGS</button>
      <button class="button button-soft" data-action="menu">⌂ &nbsp; MAIN MENU</button>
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

  sound(440, 0.06);
  void soundContext?.resume();
  startMusic(false);
}

function openCharacter(): void {
  pendingOutfit = save.outfit;
  makeModal(
    'Make it your day',
    `
    <div class="character-preview"><div class="preview-person outfit-${save.outfit}">☺</div></div>
    <label class="field-label">STUDENT NAME<input id="name-input" maxlength="18" value="${esc(save.playerName)}" /></label>
    <p class="field-label">CHOOSE YOUR OUTFIT</p>
    <div class="outfit-row">${[0, 1, 2, 3, 4].map((index) => `<button class="outfit-swatch outfit-${index} ${index === save.outfit ? 'selected' : ''}" data-outfit="${index}" aria-label="Outfit ${index + 1}"></button>`).join('')}</div>
    <button class="button button-primary full-button" data-action="save-character">LOOKS GOOD</button>`,
  );
}

function openSettings(): void {
  makeModal(
    'Game settings',
    `
    <label class="setting-row"><span>CAMERA SENSITIVITY</span><input id="sensitivity" type="range" min="0.5" max="2" step="0.1" value="${save.settings.sensitivity}" /><b id="sensitivity-value">${save.settings.sensitivity.toFixed(1)}×</b></label>
    <label class="setting-row"><span>GRAPHICS</span><select id="graphics">${['Low', 'Medium', 'High', 'Ultra'].map((level) => `<option ${save.settings.graphics === level ? 'selected' : ''}>${level}</option>`).join('')}</select></label>
    <label class="setting-row"><span>MUSIC</span><input id="music-volume" type="range" min="0" max="100" step="1" value="${save.settings.music}" /></label>
    <label class="setting-row"><span>SOUND EFFECTS</span><input id="effects-volume" type="range" min="0" max="100" step="1" value="${save.settings.effects}" /></label>
    <label class="setting-row"><span>CONTROL SIZE</span><input id="control-scale" type="range" min="0.8" max="1.25" step="0.05" value="${save.settings.controlScale}" /><b>${Math.round(save.settings.controlScale * 100)}%</b></label>
    <label class="setting-row"><span>JOYSTICK POSITION</span><input id="joystick-offset" type="range" min="-40" max="40" step="2" value="${save.settings.joystickOffsetX}" /><b>${save.settings.joystickOffsetX}px</b></label>
    <label class="setting-row"><span>BUTTON POSITION</span><input id="buttons-offset" type="range" min="-40" max="40" step="2" value="${save.settings.buttonsOffsetX}" /><b>${save.settings.buttonsOffsetX}px</b></label>
    <label class="setting-row"><span>CONTROL HEIGHT</span><input id="controls-height" type="range" min="-30" max="30" step="2" value="${save.settings.controlsOffsetY}" /><b>${save.settings.controlsOffsetY}px</b></label>
    <p class="modal-note">Changes are saved on this device. Lower graphics settings reduce shadows and resolution for smoother play.</p>`,
  );
}

function openMissions(): void {
  const open = missions.filter((mission) => !save.completed.includes(mission.id));
  const unlocked = open.filter((mission) => mission.requiredLevel <= currentLevel());
  const locked = open.filter((mission) => mission.requiredLevel > currentLevel());
  const active = activeMission;
  makeModal(
    'Campus missions',
    `
    <p class="modal-note">${save.completed.length} of ${missions.length} activities completed · ${save.xp} XP earned</p>
    ${active ? `<div class="mission-current"><span>ACTIVE MISSION</span><strong>${esc(active.title)}</strong><p>${esc(active.description)}</p><button class="button button-primary" data-action="track-mission">KEEP TRACKING</button></div>` : ''}
    <div class="mission-list">${unlocked.map((mission) => `<button class="mission-row" data-mission="${mission.id}"><span class="mission-number">${String(mission.id).padStart(2, '0')}</span><span><b>${esc(mission.title)}</b><small>${mission.category.toUpperCase()} · ${esc(mission.target)} · +${mission.xp} XP</small></span><i>›</i></button>`).join('') || '<p class="modal-note">Every mission complete. You are a campus legend!</p>'}</div>
    ${locked.length ? `<p class="modal-note">Next rank unlock: ${esc(locked[0]!.title)} at level ${locked[0]!.requiredLevel} (${locked.length} still locked).</p>` : ''}
    <p class="modal-note">Story, side, daily, rival, prank, competition, chase, and secret activities unlock as your school reputation grows.</p>`,
  );
}

function openInventory(): void {
  makeModal(
    'Your school bag',
    `
    <div class="inventory-stats"><div><b>${save.inventory.length}</b><small>ITEMS</small></div><div><b>${save.coins}</b><small>WILLOW COINS</small></div><div><b>${save.completed.length}</b><small>MISSIONS</small></div></div>
    <p class="modal-note">Campus coins found · ${save.tokens.length} / ${tokens.length}</p>
    <div class="mission-list">${gear.map((item, i) => `<button class="mission-row" data-gear="${i}" ${save.gear.includes(i) || save.coins < item.cost ? 'disabled' : ''}><span class="mission-number">✦</span><span><b>${item.name}</b><small>${item.effect}</small></span><b>${save.gear.includes(i) ? 'Equipped' : '● ' + item.cost}</b></button>`).join('')}</div>
    ${save.inventory.length ? `<div class="item-grid">${save.inventory.map((item, index) => `<div class="inventory-item"><span>${['📒', '🏀', '🔔', '✨'][index % 4]}</span><b>${esc(item)}</b></div>`).join('')}</div>` : '<div class="empty-bag">Your bag is ready for its first adventure.<br>Explore and interact to collect school keepsakes!</div>'}`,
  );
}

function openAchievements(): void {
  const items = [
    ['First Day', 'Start your Willow Creek story.', gameStarted],
    ['Campus Explorer', 'Complete 5 activities.', save.completed.length >= 5],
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
    'Hall of fame',
    `<div class="achievement-list">${items.map(([name, description, done]) => `<div class="achievement-row ${done ? 'unlocked' : ''}"><span>${done ? '★' : '☆'}</span><div><b>${name}</b><small>${description}</small></div><strong>${done ? 'EARNED' : 'LOCKED'}</strong></div>`).join('')}</div>`,
  );
}

function openMap(): void {
  const list = world.landmarks
    .map(
      (landmark) =>
        `<div class="map-list-row"><span class="map-dot"></span><b>${esc(landmark.name)}</b><small>${Math.round(player.position.distanceTo(landmark.position))}m</small></div>`,
    )
    .join('');
  makeModal(
    'Campus directory',
    `<div class="big-map"><canvas id="large-map" width="320" height="320"></canvas></div><div class="map-list">${list}</div>`,
  );
  drawLargeMap();
}

function openCredits(): void {
  makeModal(
    'Credits',
    `<p class="credits-copy"><b>School Simulator 3D</b><br>An original Willow Creek High campus sandbox.<br><br>Procedural 3D environment, characters, and synthesized sounds are created in code. No network connection or third-party game assets are required.<br><br>Built with Three.js, TypeScript, Vite, and Capacitor.</p>`,
  );
}

function pin(m: Mission | null) {
  activeMission = m;
  stages = m ? itinerary(m, world.landmarks) : [];
  stage = 0;
  practice = false;
  aim = -1;
  flight = competitionTimer = chaseTimer = directionTimer = 0;
  ball.visible = false;
}
function nextMission() {
  return missions.find((m) => !save.completed.includes(m.id) && m.requiredLevel <= currentLevel()) ?? null;
}
function setMission(m: Mission) {
  if (save.completed.includes(m.id) || m.requiredLevel > currentLevel()) return;
  if (activeMission !== m) pin(m);
  closeModal();
  renderHud();
  updateSave();
}
function completeMission(m: Mission) {
  if (m !== activeMission || save.completed.includes(m.id) || m.requiredLevel > currentLevel()) return;
  const before = currentLevel();
  save.completed.push(m.id);
  save.xp += m.xp;
  save.coins += m.coins;
  if (m.kind === 'collect' || m.kind === 'secret') save.inventory.push(m.title);
  if (m.kind === 'prank') save.trouble = Math.min(5, save.trouble + 1);
  if (m.kind === 'chase') save.trouble = 0;
  player.stamina = Math.min(100, player.stamina + 28);
  pin(nextMission());
  updateSave();
  celebrate();
  playJingle();
  // Keep the joystick mounted while crossing a checkpoint with a thumb down.
  const rank = document.querySelector('.rank-pill')!;
  rank.querySelector('span')!.textContent = 'LV ' + currentLevel();
  rank.querySelector('strong')!.textContent = rankForLevel(currentLevel());
  rank.querySelector('i')!.style.width =
    (currentLevel() === 100 ? 100 : (100 * xpIntoLevel()) / xpToNextLevel(currentLevel())) + '%';
  document.querySelector('.coin-pill')!.textContent = '● ' + save.coins;
  const next = nextMission();
  document.querySelector('.objective-card small')!.textContent = next ? 'MISSION ' + next.id : 'FREE PLAY';
  document.querySelector('.objective-card strong')!.textContent = next?.title ?? 'Campus legend';
  notify(
    (next ? (before < currentLevel() ? 'Level ' + currentLevel() + '! ' : 'Complete! ') : 'All 50 complete! ') +
      '+' +
      m.xp +
      ' XP · +' +
      m.coins +
      ' coins',
  );
}
function near() {
  const target = stages[stage]?.at;
  if (!target || player.position.distanceTo(target) > 2.25) return false;
  const origin = player.position.clone();
  origin.y += 1.18;
  const dir = target.clone().sub(player.position);
  const length = dir.length();
  return length < 0.1 || clearance(origin, dir.normalize(), length, world.blockers) >= length - 0.01;
}
function doAction() {
  const m = activeMission;
  if (flight || chaseTimer || competitionTimer) return;
  if (aim >= 0) {
    scored = onTarget(aimValue(aim), save.gear.includes(2));
    aim = -1;
    flight = 1;
    shotStart.copy(player.position);
    shotStart.y += shotEnd.x < 0 ? 2.12 : 0.32;
    shotStart.x += 0.44;
    if (shotEnd.x < 0) shotStart.z += 0.31;
    ball.position.copy(shotStart);
    ball.visible = true;
    if (!scored) shotEnd.z += shotEnd.x < 0 ? 1.55 : 5;
    sound(320);
    return;
  }
  if (m && near()) {
    if (m.kind === 'reach') {
      notify([8, 42].includes(m.id) ? 'Crouch inside the ring' : 'Step into the ring');
      return;
    }
    if (m.kind === 'chase') {
      const prefect = npcs[0]!;
      prefect.actor.position.set(1, 0.15, -10);
      prefect.pause = 0;
      save.trouble = Math.max(3, save.trouble);
      chaseTimer = 10;
      grace = 1;
      notify('Run! Stay clear of the red cap for 10 seconds.');
      return;
    }
    if (isShot(m.id)) {
      beginShot(m);
      return;
    }
    if (stage + 1 < stages.length) {
      stage++;
      directionTimer = 0;
      sound(720);
      if (isRace(m.id)) {
        competitionTimer = m.id === 18 ? 32 : 13;
        notify('Run through the gold gates!');
      } else notify('Found it! Next stop · ' + stages[stage]!.label);
      return;
    }
    completeMission(m);
    return;
  }
  const place = world.landmarks.find((p) => p.position.distanceTo(player.position) < 3);
  if (place?.name === 'Principal Office' && save.trouble) {
    save.trouble = 0;
    updateSave();
    notify('Hall pass checked. Trouble cleared!');
    return;
  }
  if (place?.name === 'Basketball Court' || place?.name === 'Football Ground') {
    const practice = missions[place.name === 'Basketball Court' ? 5 : 38]!;
    if (save.completed.includes(practice.id) && player.position.distanceTo(place.position) < 2.2) {
      beginShot(practice);
      return;
    }
  }
  if (npcs.some((n) => n.actor.position.distanceTo(player.position) < 3)) {
    triggerEmote();
    notify('Hey, ' + save.playerName + '! See you at lunch.');
    return;
  }
  notify(m ? stages[stage]!.label + ' · Follow the gold arrow' : 'All activities complete. Explore the campus!');
}
let practice = false;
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
  if (aim >= 0) {
    aim += dt;
    return;
  }
  if (flight) {
    flight = Math.max(0, flight - dt);
    const t = 1 - flight;
    ball.position.lerpVectors(shotStart, shotEnd, t);
    ball.position.y += 4 * t * (1 - t) * (shotEnd.x < 0 ? 2.1 : 1.25);
    if (!flight) {
      ball.visible = false;
      if (practice) {
        practice = false;
        if (scored) {
          celebrate();
          playJingle();
          notify('Nice shot!');
        } else notify('Missed! Try again.');
      } else if (scored && m) completeMission(m);
      else notify('Close! Tap Aim to retry.');
    }
    return;
  }
  if (!m) return;
  if (chaseTimer) {
    chaseTimer = Math.max(0, chaseTimer - dt);
    grace -= dt;
    if (grace <= 0 && npcs[0]!.actor.position.distanceTo(player.position) < 1.38) {
      chaseTimer = 0;
      save.trouble = 0;
      notify('Tagged! Return to the lockers to retry.');
    } else if (!chaseTimer) completeMission(m);
    return;
  }
  if (competitionTimer) {
    competitionTimer = Math.max(0, competitionTimer - dt);
    if (!competitionTimer) {
      stage = 0;
      directionTimer = 0;
      notify('Time up! Return to the start to try again.');
    } else if (near()) {
      if (stage === stages.length - 1) completeMission(m);
      else {
        stage++;
        directionTimer = 0;
        sound(660);
      }
    }
    return;
  }
  if (m.kind === 'reach' && player.grounded && near() && (![8, 42].includes(m.id) || player.crouching))
    completeMission(m);
}

function doJump(): void {
  if (!player.grounded || aim >= 0 || flight) return;
  player.velocityY = 7.3;
  player.grounded = false;

  sound(260, 0.08, 'triangle');
}

function toggleCrouch(): void {
  player.crouching = !player.crouching;
  playerGroup.scale.y = player.crouching ? 0.76 : 1;
  notify(player.crouching ? 'Crouching — nice and sneaky.' : 'Back on your feet!');
}

function triggerEmote(): void {
  wave = 1.1;
  sound(740, 0.16, 'sine');
  notify('You give the campus a confident wave.');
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
    zoom = size / (big ? 173 : 66),
    p = player.position;
  ctx.save();
  ctx.fillStyle = '#9dd478';
  ctx.fillRect(0, 0, size, size);
  ctx.translate(size / 2, size / 2);
  ctx.scale(zoom, zoom);
  ctx.translate(big ? 0 : -p.x, big ? -20 : -p.z);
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
    ctx.arc(x, z, r, 0, 7);
    ctx.fill();
  };
  dot(0, 43, 3.55, '#42a8e0');
  ctx.fillStyle = '#db7350';
  ctx.fillRect(-25, -40, 50, 24);
  for (const x of [-41, 27]) for (const z of [-28, -4, 13]) ctx.fillRect(x, z, 14, z === -28 ? 13 : 9);
  for (const npc of npcs)
    dot(npc.actor.position.x, npc.actor.position.z, 1.25, npc === npcs[0] ? '#be273d' : '#fff');
  const target = stages[stage]?.at;
  if (target && !chaseTimer) {
    ctx.strokeStyle = '#8c551a';
    ctx.lineWidth = 1;
    ctx.setLineDash([1, 1]);
    ctx.beginPath();
    ctx.moveTo(p.x, p.z);
    ctx.lineTo(route.x, route.z);
    ctx.stroke();
    dot(target.x, target.z, 3, '#7f4307');
    dot(target.x, target.z, 2.25, '#ffde36');
  }
  ctx.translate(p.x, p.z);
  ctx.rotate(-player.cameraYaw);
  ctx.fillStyle = '#184a99';
  ctx.beginPath();
  ctx.moveTo(0, -4);
  ctx.lineTo(2.8, 3);
  ctx.lineTo(0, 2);
  ctx.lineTo(-2.8, 3);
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
  if (action === 'play' || action === 'resume') {
    enterGame();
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
    playerGroup.getObjectByName('body')?.traverse((obj) => {
      if (obj instanceof THREE.Mesh) obj.geometry.dispose();
    });
    playerGroup = createStudent(save.outfit);
    world.scene.add(playerGroup);
    viewportResize();
    closeModal();
    notify(`Looking good, ${save.playerName}!`);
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
  const target = event.target as HTMLElement;
  const actionElement = target.closest<HTMLElement>('[data-action]');
  if (event instanceof PointerEvent && event.pointerType === 'touch' && target.closest('.control-button')) return;
  const action = actionElement?.dataset.action;
  if (action) {
    if (!soundContext && menuOpen) sound(587.33, 0.08);
    if (soundContext && musicTimer === 0) startMusic(menuOpen);
    handleAction(action);
  }
  const gearButton = target.closest<HTMLElement>('[data-gear]');
  if (gearButton && buyGear(save, Number(gearButton.dataset.gear))) {
    updateSave();
    document.querySelector('.coin-pill')!.textContent = '● ' + save.coins;
    sound(720);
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
  if (target.id === 'sensitivity') {
    save.settings.sensitivity = Number(target.value);
    const label = document.querySelector('#sensitivity-value');
    if (label) label.textContent = `${save.settings.sensitivity.toFixed(1)}×`;
    updateSave();
  } else if (target.id === 'music-volume') {
    save.settings.music = Number(target.value);
    startMusic(musicInMenu);
    updateSave();
  } else if (target.id === 'effects-volume') {
    save.settings.effects = Number(target.value);
    updateSave();
  } else if (target.id === 'control-scale') {
    save.settings.controlScale = Number(target.value);
    applyControlSettings();
    target.nextElementSibling!.textContent = `${Math.round(save.settings.controlScale * 100)}%`;
    updateSave();
  } else if (target.id === 'joystick-offset') {
    save.settings.joystickOffsetX = Number(target.value);
    applyControlSettings();
    target.nextElementSibling!.textContent = `${save.settings.joystickOffsetX}px`;
    updateSave();
  } else if (target.id === 'buttons-offset') {
    save.settings.buttonsOffsetX = Number(target.value);
    applyControlSettings();
    target.nextElementSibling!.textContent = `${save.settings.buttonsOffsetX}px`;
    updateSave();
  } else if (target.id === 'controls-height') {
    save.settings.controlsOffsetY = Number(target.value);
    applyControlSettings();
    target.nextElementSibling!.textContent = `${save.settings.controlsOffsetY}px`;
    updateSave();
  }
});

overlay.addEventListener('change', (event) => {
  const target = event.target;
  if (target instanceof HTMLSelectElement && target.id === 'graphics') {
    save.settings.graphics = target.value;
    viewportResize();
    updateSave();
  }
});

overlay.addEventListener('pointerdown', (event) => {
  const target = event.target as HTMLElement;
  if (menuOpen || pauseOpen || overlayModal) return;
  const control = target.closest<HTMLElement>('.control-button');
  if (control && event.pointerType === 'touch') {
    event.preventDefault();
    handleAction(control.dataset.action!);
    return;
  }
  if (target.closest('#joystick') && joystickPointer === null) {
    event.preventDefault();
    joystickPointer = event.pointerId;
    const rect = target.closest('#joystick')!.getBoundingClientRect();
    joyOrigin = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    (target.closest('#joystick') as HTMLElement).setPointerCapture(event.pointerId);
    touchMovement(event);
    return;
  }
  if (!cameraDragging && !target.closest('button, input, select, #joystick') && aim < 0 && !flight) {
    overlay.setPointerCapture(event.pointerId);
    cameraDragging = { x: event.clientX, y: event.clientY, id: event.pointerId };
  }
});

overlay.addEventListener('pointermove', (event) => {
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

function stopPointer(event: PointerEvent): void {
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

function stopInput() {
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
overlay.addEventListener('lostpointercapture', stopPointer);
function back() {
  if (overlayModal) closeModal();
  else if (pauseOpen) enterGame();
  else if (!menuOpen) renderPause();
}
window.addEventListener('keydown', (e) => {
  if (e.repeat || e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
  const key = e.key.toLowerCase();
  if (key === 'escape' || key === 'p') {
    back();
    return;
  }
  if (menuOpen || pauseOpen || overlayModal) return;
  keys.add(key);
  if (key === 'e') doAction();
  if (key === 'c') toggleCrouch();
  if (key === 'm') openMap();
  if (key === ' ') {
    e.preventDefault();
    doJump();
  }
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
window.addEventListener('blur', stopInput);
void App.addListener('backButton', back).catch(() => {});

const viewportResize = () => {
  const width = window.innerWidth;
  const height = window.innerHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
  const quality = ['Low', 'Medium', 'High', 'Ultra'].indexOf(save.settings.graphics);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, [0.8, 1.1, 1.45, 1.8][quality] ?? 1));
  renderer.shadowMap.enabled = quality > 0;
  renderer.shadowMap.autoUpdate = quality >= 2;
  for (const group of [playerGroup, npcContainer])
    group.traverse((part) => {
      if (part instanceof THREE.Mesh && !part.material.transparent) part.castShadow = quality >= 2;
    });
  renderer.shadowMap.needsUpdate = true;
  if (menuOpen) previewCampus();
};
window.addEventListener('resize', viewportResize);
document.addEventListener('contextmenu', (event) => event.preventDefault());

function updateHud(dt: number) {
  dayClock = (dayClock + dt * 0.02) % 24;
  const hour = Math.floor(dayClock),
    minute = Math.floor((dayClock % 1) * 60);
  if (hour !== lastBellHour) {
    lastBellHour = hour;
    if (hour >= 8 && hour <= 15) sound(880, 0.3);
  }
  const light = THREE.MathUtils.clamp(Math.sin(((dayClock - 6) * Math.PI) / 12) * 1.45, 0.12, 1);
  currentSky.copy(nightSky).lerp(daylightSky, light);
  world.scene.background = currentSky;
  if (world.scene.fog instanceof THREE.Fog)
    world.scene.fog.color.copy(currentSky).lerp(new THREE.Color(0xe9f7ff), light * 0.48);
  world.sun.intensity = 0.33 + light * 1.65;
  world.ambient.intensity = 0.81 + light * 0.91;
  document.getElementById('clock-label')!.textContent =
    String(hour).padStart(2, '0') + ':' + String(minute).padStart(2, '0');
  document.getElementById('stamina-bar')!.style.width = player.stamina + '%';
  document.querySelector('.stars')!.textContent = save.trouble
    ? '★'.repeat(save.trouble) + '☆'.repeat(5 - save.trouble)
    : '';
  const m = activeMission,
    target = stages[stage],
    p = player.position;
  const shot = aim >= 0 || flight > 0;
  const ready = near() && !competitionTimer && !chaseTimer && m?.kind !== 'reach';
  const action = document.getElementById('action-button')!;
  action.classList.toggle('ready', ready || shot);
  action.querySelector('small')!.textContent = shot ? 'Shoot' : ready ? target!.verb : 'Action';
  const gauge = document.getElementById('timing')!;
  gauge.hidden = aim < 0;
  gauge.classList.toggle('boost', save.gear.includes(2));
  if (aim >= 0) gauge.querySelector('b')!.style.left = aimValue(aim) * 100 + '%';
  const objective = document.getElementById('objective-copy')!;
  const compass = document.querySelector<HTMLElement>('.guidance')!;
  compass.hidden = !target && !shot;
  missionMarker.visible = !!target && !shot && !chaseTimer;
  if (shot) {
    objective.textContent = flight ? 'Shot in flight' : (shotEnd.x < 0 ? 'Basketball' : 'Football') + ' · Timing';
    document.getElementById('bearing')!.textContent = '';
    document.getElementById('distance')!.textContent = flight ? '' : 'Shoot in the green';
    compass.hidden = !!flight;
  } else if (target && m) {
    const dist = p.distanceTo(target.at);
    const sneak = [8, 42].includes(m.id);
    objective.textContent = chaseTimer
      ? 'Avoid the red cap'
      : competitionTimer
        ? target.label
        : ready
          ? 'Tap ' + target.verb + ' · ' + target.label
          : (sneak ? 'Crouch · ' : '') + target.label;
    directionTimer -= dt;
    if (directionTimer <= 0) {
      route = guide(p, target.at);
      directionTimer = 0.18;
    }
    const dx = route.x - p.x,
      dz = route.z - p.z;
    const arrow = document.getElementById('bearing')!;
    arrow.textContent = chaseTimer ? '' : '➤';
    arrow.style.transform = 'rotate(' + (Math.atan2(dz, dx) + player.cameraYaw) + 'rad)';
    document.getElementById('distance')!.textContent = chaseTimer
      ? 'Tag · ' + chaseTimer.toFixed(1) + 's'
      : (competitionTimer ? competitionTimer.toFixed(1) + 's · ' : '') + Math.ceil(dist) + ' m';
    missionMarker.position.copy(target.at);
    markerRing.position.y = 0.14;
    markerArrow.position.y = 3.83 + Math.sin(performance.now() * 0.004) * 0.18;
  } else objective.textContent = 'Explore or replay sports';
  mapTimer -= dt;
  if (mapTimer <= 0) {
    drawMinimap();
    mapTimer = 0.12;
  }
}
let pursuit = 0;
function updateNpcs(dt: number) {
  pursuit -= dt;
  for (const [i, n] of npcs.entries()) {
    const pos = n.actor.position;
    if (i === 0 && activeMission?.id === 1) {
      n.actor.visible = true;
      pose(n.actor, 0, 0, false, performance.now() * 0.00052);
      continue;
    }
    const chase = save.trouble >= 3 && (n.mood === 'prefect' || save.trouble >= 5);
    n.pause = Math.max(0, n.pause - dt);
    if (chase) {
      if (pursuit <= 0 || pos.distanceTo(n.destination) < 0.5) n.destination.copy(guide(pos, player.position));
    } else if (n.pause <= 0 && pos.distanceTo(n.destination) < 0.7) {
      n.node = (n.node + 1) % npcWaypoints.length;
      n.destination.copy(npcWaypoints[n.node]!);
      n.pause = 0.4 + Math.random() * 1.3;
    }
    const dx = n.destination.x - pos.x,
      dz = n.destination.z - pos.z,
      dist = Math.hypot(dx, dz);
    const moving = (chase || n.pause <= 0) && dist > 0.14;
    if (moving) {
      const step = Math.min(dist, dt * (chase ? 3.55 : n.speed));
      pos.x += (dx * step) / dist;
      pos.z += (dz * step) / dist;
      n.actor.rotation.y = Math.atan2(dx, dz);
      resolveCollision(pos, world.blockers, 0.37);
      n.phase += step * 2.85;
    }
    n.actor.visible = pos.distanceToSquared(player.position) < (save.settings.graphics === 'Low' ? 900 : 2704);
    if (n.actor.visible)
      pose(
        n.actor,
        n.phase,
        moving ? 0.72 : 0,
        false,
        i === 0 && activeMission?.id === 1 ? performance.now() / 1000 : 0,
      );
    if (chase && !chaseTimer && pos.distanceTo(player.position) < 1.45) {
      save.trouble = Math.max(0, save.trouble - 1);
      notify('Prefect warning · One star cleared');
    }
  }
  if (pursuit <= 0) pursuit = 0.45;
}
function updateCamera(dt: number, snap = false) {
  const p = player.position;
  cameraTarget.set(p.x, p.y + (player.crouching ? 1.21 : 1.63), p.z);
  // Frame the basket over the student's shoulder, away from their head and the gauge.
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
  camera.position.copy(cameraPosition);
  if (shooting) {
    cameraTarget.x += shotEnd.x < 0 ? 2 : 3;
    cameraTarget.y += shotEnd.x < 0 ? 0.24 : 0.1;
  }
  camera.lookAt(cameraTarget);
  playerGroup.visible = boom > 1.23;
  const fov = 58 + Math.max(0, player.speed - 4) * 1.6;
  camera.fov = snap ? fov : THREE.MathUtils.damp(camera.fov, fov, 6, dt);
  camera.updateProjectionMatrix();
}
function updatePlayer(dt: number) {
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
    player.stamina + dt * (sprint ? (save.gear.includes(1) ? -10.5 : -15) : 14),
    0,
    100,
  );
  if (!player.stamina) exhausted = true;
  walkDirection
    .set(moveInput.x, 0, -moveInput.y)
    .applyAxisAngle(up, player.cameraYaw)
    .multiplyScalar(player.crouching ? 2.6 : sprint ? (save.gear.includes(0) ? 9.55 : 8.3) : 4.9);
  horizontalVelocity.lerp(walkDirection, 1 - Math.exp(-dt * (moveInput.lengthSq() ? 14 : 22)));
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
  wave = Math.max(0, wave - dt);
  walkCycle += dt * player.speed * 2;
  pose(playerGroup, walkCycle, Math.min(1, player.speed / 5), !player.grounded, wave);
  updateActivity(dt);
  updateCamera(dt);
}
function animate(timestamp?: number) {
  requestAnimationFrame(animate);
  timer.update(timestamp);
  if (document.hidden) return;
  const dt = Math.min(timer.getDelta(), 0.1);
  if (menuOpen) {
    pose(playerGroup, 0, 0, false, Math.sin(performance.now() * 0.0016) > 0.65 ? performance.now() * 0.00032 : 0);
  } else if (!pauseOpen && !overlayModal) {
    let left = dt;
    while (left > 0) {
      const step = Math.min(left, 1 / 45);
      updatePlayer(step);
      updateNpcs(step);
      left -= step;
    }
    updateTokens(performance.now() / 1000);
    updateHud(dt);
    particles(dt);
    lastAutoSave += dt;
    if (lastAutoSave >= 12) {
      lastAutoSave = 0;
      updateSave();
    }
  }
  renderer.render(world.scene, camera);
}
pin(
  missions.find(
    (m) => m.id === save.pinned && !save.completed.includes(m.id) && m.requiredLevel <= currentLevel(),
  ) ?? nextMission(),
);
player.position.y = floorHeight(player.position);
resolveCollision(player.position, world.blockers, 0.43);
populateMenu();
applyControlSettings();
viewportResize();
animate();
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (!menuOpen && !pauseOpen) {
      closeModal();
      renderPause();
    }
    void soundContext?.suspend();
  } else void soundContext?.resume();
});
