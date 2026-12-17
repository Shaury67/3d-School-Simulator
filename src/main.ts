import * as THREE from 'three';
import { App } from '@capacitor/app';
import {
  levelFromXp,
  loadSave,
  missions,
  rankForLevel,
  saveGame,
  xpToNextLevel,
  type Mission,
  type SaveData,
} from './game/progression';
import { createSchoolWorld, createStudent, resolveCollision, type SchoolWorld } from './game/world';
import './style.css';

type Npc = {
  actor: THREE.Group;
  destination: THREE.Vector3;
  speed: number;
  mood: 'friendly' | 'curious' | 'silly' | 'prefect';
  pause: number;
  phase: number;
};

const gameRoot = document.querySelector<HTMLDivElement>('#game')!;
const overlay = document.querySelector<HTMLDivElement>('#overlay')!;
const world: SchoolWorld = createSchoolWorld();
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
gameRoot.append(renderer.domElement);

const camera = new THREE.PerspectiveCamera(54, window.innerWidth / window.innerHeight, 0.1, 260);
const timer = new THREE.Timer();
const save: SaveData = loadSave();
const player = {
  position: new THREE.Vector3(save.location.x, 0, save.location.z),
  velocityY: 0,
  yaw: Math.PI,
  cameraYaw: 0,
  cameraPitch: 0.2,
  speed: 0,
  stamina: 100,
  crouching: false,
  grounded: true,
};
let activeMission: Mission | null = null;
let menuOpen = true;
let pauseOpen = false;
let gameStarted = false;
let cameraDragging: { x: number; y: number; id: number } | null = null;
let joystickPointer: number | null = null;
let joyOrigin = { x: 0, y: 0 };
let joyAxis = { x: 0, y: 0 };
let jumpQueued = false;
let sprintHeld = false;
let lastAutoSave = 0;
let notificationTimer = 0;
let chaseTimer = 0;
let competitionTimer = 0;
let dayClock = 8.15;
let lastBellHour = 8;
let soundContext: AudioContext | null = null;
let musicTimer = 0;
let musicIndex = 0;
let musicInMenu = true;
let overlayModal: string | null = null;
const keys = new Set<string>();
const raycaster = new THREE.Raycaster();
const cameraTarget = new THREE.Vector3();
const cameraPosition = new THREE.Vector3();
const cameraDirection = new THREE.Vector3();
const walkDirection = new THREE.Vector3();
const horizontalVelocity = new THREE.Vector3();
const moveInput = new THREE.Vector2();
const daylightSky = new THREE.Color(0x9dd4e5);
const nightSky = new THREE.Color(0x18223d);
const currentSky = new THREE.Color();
const playerGroup = createStudent(save.outfit);
playerGroup.position.copy(player.position);
world.scene.add(playerGroup);
const missionMarker = new THREE.Group();
const markerRing = new THREE.Mesh(
  new THREE.TorusGeometry(0.7, 0.11, 8, 24),
  new THREE.MeshStandardMaterial({ color: 0xffd06e, emissive: 0x794314, emissiveIntensity: 0.6 }),
);
markerRing.rotation.x = Math.PI / 2;
const markerArrow = new THREE.Mesh(
  new THREE.ConeGeometry(0.38, 0.8, 8),
  new THREE.MeshStandardMaterial({ color: 0xffd06e, emissive: 0x794314, emissiveIntensity: 0.6 }),
);
markerArrow.position.y = 1.15;
missionMarker.add(markerRing, markerArrow);
world.scene.add(missionMarker);

const npcWaypoints = world.npcWaypoints;
const npcs: Npc[] = [];
const npcContainer = new THREE.Group();
world.scene.add(npcContainer);
const wantedNpcCount = 9;
for (let index = 0; index < wantedNpcCount; index++) {
  const npc = createStudent((index + 1) % 5, 0.88 + Math.random() * 0.1);
  const start = npcWaypoints[index % npcWaypoints.length]!.clone();
  start.x += (Math.random() - 0.5) * 5;
  start.z += (Math.random() - 0.5) * 3;
  npc.position.copy(start);
  npcContainer.add(npc);
  npcs.push({
    actor: npc,
    destination: npcWaypoints[(index + 2) % npcWaypoints.length]!.clone(),
    speed: 1.05 + Math.random() * 0.7,
    mood: index === 0 ? 'prefect' : (['friendly', 'curious', 'silly'] as const)[index % 3]!,
    pause: Math.random() * 2.5,
    phase: Math.random() * Math.PI * 2,
  });
}

function esc(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!);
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
    save.location = { x: player.position.x, z: player.position.z };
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

function renderMenu(): void {
  overlay.innerHTML = `
    <div class="title-screen">
      <div class="brand-mark">WC</div>
      <p class="eyebrow">A CAMPUS FULL OF POSSIBILITIES</p>
      <h1>SCHOOL SIMULATOR<br><span>3D</span></h1>
      <p class="title-copy">Your first day. Your own rules.<br>Make a name for yourself at Willow Creek High.</p>
      <div class="menu-buttons">
        <button class="button button-primary" data-action="play">▶ &nbsp; PLAY</button>
        <button class="button button-soft" data-action="continue">↻ &nbsp; CONTINUE</button>
        <button class="button button-soft" data-action="character">✦ &nbsp; CHARACTER</button>
        <button class="button button-soft" data-action="settings">⚙ &nbsp; SETTINGS</button>
        <button class="button button-soft" data-action="achievements">★ &nbsp; ACHIEVEMENTS</button>
        <button class="button button-soft" data-action="credits">ⓘ &nbsp; CREDITS</button>
      </div>
      <p class="offline-note"><span class="online-dot"></span> READY TO PLAY OFFLINE</p>
      <div class="menu-bottom"><span>WILLOW CREEK HIGH SCHOOL</span><span>DAY 01 · 08:15 AM</span></div>
    </div>
    <div id="modal"></div>
    <div id="toast" role="status"></div>`;
  menuOpen = true;
  pauseOpen = false;
}

function renderHud(): void {
  const rank = rankForLevel(currentLevel());
  const requirement = xpToNextLevel(currentLevel());
  const progress = Math.min(100, (xpIntoLevel() / requirement) * 100);
  const starString = '★'.repeat(save.trouble) + '☆'.repeat(5 - save.trouble);
  overlay.innerHTML = `
    <header class="hud-top">
      <div class="mini-brand"><b>WC</b><span>SCHOOL<br><small>SIMULATOR 3D</small></span></div>
      <div class="rank-pill"><span>LEVEL ${currentLevel()}</span><strong>${esc(rank)}</strong><div class="xp-track"><i style="width:${progress}%"></i></div></div>
      <div class="hud-top-right"><span class="coin-pill">✦ ${save.coins}</span><button class="icon-button" data-action="pause" aria-label="Pause">Ⅱ</button></div>
    </header>
    <section class="objective-card">
      <span class="objective-icon">${activeMission ? '✦' : '⌖'}</span>
      <div><small>${activeMission ? `MISSION ${String(activeMission.id).padStart(2, '0')}` : 'YOUR NEXT MOVE'}</small><strong id="objective-title">${activeMission ? esc(activeMission.title) : 'Explore Willow Creek'}</strong><p id="objective-copy">${activeMission ? esc(activeMission.description) : 'Find a landmark and tap the action button to discover school life.'}</p></div>
      <button class="objective-close" data-action="missions" aria-label="Missions">☷</button>
    </section>
    <div class="trouble-panel"><small>TROUBLE</small><span class="stars">${starString}</span><span class="trouble-count">${save.trouble}/5</span></div>
    <div class="minimap"><canvas id="minimap" width="160" height="160"></canvas><span>N</span><div class="map-label">CAMPUS</div></div>
    <div class="status-bottom"><div class="stamina-block"><small>STAMINA</small><div class="stamina-track"><i id="stamina-bar" style="width:${player.stamina}%"></i></div></div><div class="day-clock">☀ &nbsp;<span id="clock-label">08:15 AM</span></div></div>
    <div class="controls">
      <div class="joystick" id="joystick"><div class="joy-base"></div><div class="joy-knob" id="joy-knob"></div></div>
      <div class="right-controls">
        <button class="control-button small-control" data-action="crouch"><span>◡</span><small>CROUCH</small></button>
        <button class="control-button small-control" data-action="sprint"><span>»</span><small>SPRINT</small></button>
        <button class="control-button" data-action="jump"><span>↑</span><small>JUMP</small></button>
        <button class="control-button action-control" id="action-button" data-action="interact"><span>✦</span><small>ACTION</small></button>
      </div>
    </div>
    <nav class="bottom-nav"><button data-action="missions">☷<small>MISSIONS</small></button><button data-action="inventory">▣<small>BAG</small></button><button data-action="emote">☺<small>EMOTE</small></button><button data-action="map">⌖<small>MAP</small></button></nav>
    <div id="modal"></div><div id="toast" role="status"></div>`;
  menuOpen = false;
  pauseOpen = false;
  drawMinimap();
}

function applyControlSettings(): void {
  const rootStyle = document.documentElement.style;
  rootStyle.setProperty('--control-scale', String(save.settings.controlScale));
  rootStyle.setProperty('--joystick-offset-x', `${save.settings.joystickOffsetX}px`);
  rootStyle.setProperty('--buttons-offset-x', `${save.settings.buttonsOffsetX}px`);
  rootStyle.setProperty('--controls-offset-y', `${save.settings.controlsOffsetY}px`);
}

function renderPause(): void {
  overlay.innerHTML = `
    <div class="pause-screen"><div class="pause-card"><p class="eyebrow">WILLOW CREEK HIGH</p><h1>TAKE A BREATHER</h1><p>Your school day is paused.</p>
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
  player.position.set(save.location.x, 0, save.location.z);
  player.yaw = 0;
  player.cameraYaw = 0;
  renderHud();
  notify('Welcome to Willow Creek High. Explore anywhere!');
  sound(440, 0.06);
  void soundContext?.resume();
  startMusic(false);
}

function openCharacter(): void {
  makeModal('Make it your day', `
    <div class="character-preview"><div class="preview-person outfit-${save.outfit}">☺</div></div>
    <label class="field-label">STUDENT NAME<input id="name-input" maxlength="18" value="${esc(save.playerName)}" /></label>
    <p class="field-label">CHOOSE YOUR OUTFIT</p>
    <div class="outfit-row">${[0, 1, 2, 3, 4].map((index) => `<button class="outfit-swatch outfit-${index} ${index === save.outfit ? 'selected' : ''}" data-outfit="${index}" aria-label="Outfit ${index + 1}"></button>`).join('')}</div>
    <button class="button button-primary full-button" data-action="save-character">LOOKS GOOD</button>`);
}

function openSettings(): void {
  makeModal('Game settings', `
    <label class="setting-row"><span>CAMERA SENSITIVITY</span><input id="sensitivity" type="range" min="0.5" max="2" step="0.1" value="${save.settings.sensitivity}" /><b id="sensitivity-value">${save.settings.sensitivity.toFixed(1)}×</b></label>
    <label class="setting-row"><span>GRAPHICS</span><select id="graphics">${['Low', 'Medium', 'High', 'Ultra'].map((level) => `<option ${save.settings.graphics === level ? 'selected' : ''}>${level}</option>`).join('')}</select></label>
    <label class="setting-row"><span>MUSIC</span><input id="music-volume" type="range" min="0" max="100" step="1" value="${save.settings.music}" /></label>
    <label class="setting-row"><span>SOUND EFFECTS</span><input id="effects-volume" type="range" min="0" max="100" step="1" value="${save.settings.effects}" /></label>
    <label class="setting-row"><span>CONTROL SIZE</span><input id="control-scale" type="range" min="0.8" max="1.25" step="0.05" value="${save.settings.controlScale}" /><b>${Math.round(save.settings.controlScale * 100)}%</b></label>
    <label class="setting-row"><span>JOYSTICK POSITION</span><input id="joystick-offset" type="range" min="-40" max="40" step="2" value="${save.settings.joystickOffsetX}" /><b>${save.settings.joystickOffsetX}px</b></label>
    <label class="setting-row"><span>BUTTON POSITION</span><input id="buttons-offset" type="range" min="-40" max="40" step="2" value="${save.settings.buttonsOffsetX}" /><b>${save.settings.buttonsOffsetX}px</b></label>
    <label class="setting-row"><span>CONTROL HEIGHT</span><input id="controls-height" type="range" min="-30" max="30" step="2" value="${save.settings.controlsOffsetY}" /><b>${save.settings.controlsOffsetY}px</b></label>
    <p class="modal-note">Changes are saved on this device. Lower graphics settings reduce shadows and resolution for smoother play.</p>`);
}

function openMissions(): void {
  const open = missions.filter((mission) => !save.completed.includes(mission.id));
  const unlocked = open.filter((mission) => mission.requiredLevel <= currentLevel());
  const locked = open.filter((mission) => mission.requiredLevel > currentLevel());
  const active = activeMission;
  makeModal('Campus missions', `
    <p class="modal-note">${save.completed.length} of ${missions.length} activities completed · ${save.xp} XP earned</p>
    ${active ? `<div class="mission-current"><span>ACTIVE MISSION</span><strong>${esc(active.title)}</strong><p>${esc(active.description)}</p><button class="button button-primary" data-action="track-mission">KEEP TRACKING</button></div>` : ''}
    <div class="mission-list">${unlocked.slice(0, 12).map((mission) => `<button class="mission-row" data-mission="${mission.id}"><span class="mission-number">${String(mission.id).padStart(2, '0')}</span><span><b>${esc(mission.title)}</b><small>${mission.category.toUpperCase()} · ${esc(mission.target)} · +${mission.xp} XP</small></span><i>›</i></button>`).join('') || '<p class="modal-note">Every mission complete. You are a campus legend!</p>'}</div>
    ${locked.length ? `<p class="modal-note">Next rank unlock: ${esc(locked[0]!.title)} at level ${locked[0]!.requiredLevel} (${locked.length} still locked).</p>` : ''}
    <p class="modal-note">Story, side, daily, rival, prank, competition, chase, and secret activities unlock as your school reputation grows.</p>`);
}

function openInventory(): void {
  makeModal('Your school bag', `
    <div class="inventory-stats"><div><b>${save.inventory.length}</b><small>ITEMS</small></div><div><b>${save.coins}</b><small>WILLOW COINS</small></div><div><b>${save.completed.length}</b><small>MISSIONS</small></div></div>
    ${save.inventory.length ? `<div class="item-grid">${save.inventory.map((item, index) => `<div class="inventory-item"><span>${['📒', '🏀', '🔔', '✨'][index % 4]}</span><b>${esc(item)}</b></div>`).join('')}</div>` : '<div class="empty-bag">Your bag is ready for its first adventure.<br>Explore and interact to collect school keepsakes!</div>'}`);
}

function openAchievements(): void {
  const items = [
    ['First Day', 'Start your Willow Creek story.', gameStarted],
    ['Campus Explorer', 'Complete 5 activities.', save.completed.length >= 5],
    ['Busy Bee', 'Complete 15 activities.', save.completed.length >= 15],
    ['School Celebrity', 'Reach level 10.', currentLevel() >= 10],
    ['Clean Getaway', 'Finish a chase with no trouble.', save.trouble === 0 && save.completed.some((id) => missions[id - 1]?.kind === 'chase')],
    ['Ultimate Chaos King', 'Reach level 100.', currentLevel() >= 100],
  ] as const;
  makeModal('Hall of fame', `<div class="achievement-list">${items.map(([name, description, done]) => `<div class="achievement-row ${done ? 'unlocked' : ''}"><span>${done ? '★' : '☆'}</span><div><b>${name}</b><small>${description}</small></div><strong>${done ? 'EARNED' : 'LOCKED'}</strong></div>`).join('')}</div>`);
}

function openMap(): void {
  const list = world.landmarks.map((landmark) => `<div class="map-list-row"><span class="map-dot"></span><b>${esc(landmark.name)}</b><small>${Math.round(player.position.distanceTo(landmark.position))}m</small></div>`).join('');
  makeModal('Campus directory', `<div class="big-map"><canvas id="large-map" width="320" height="320"></canvas></div><div class="map-list">${list}</div>`);
  drawLargeMap();
}

function openCredits(): void {
  makeModal('Credits', `<p class="credits-copy"><b>School Simulator 3D</b><br>An original Willow Creek High campus sandbox.<br><br>Procedural 3D environment, characters, and synthesized sounds are created in code. No network connection or third-party game assets are required.<br><br>Built with Three.js, TypeScript, Vite, and Capacitor.</p>`);
}

function setMission(mission: Mission): void {
  activeMission = mission;
  closeModal();
  if (!menuOpen) renderHud();
  notify(`Mission pinned: ${mission.title}`);
}

function nearestLandmark(): { name: string; distance: number } {
  const closest = world.landmarks
    .map((landmark) => ({ name: landmark.name, distance: player.position.distanceTo(landmark.position) }))
    .sort((a, b) => a.distance - b.distance)[0];
  return closest ?? { name: 'Campus', distance: 999 };
}

function nearestInteractive(): { name: string; distance: number; kind: string } {
  const closest = world.interactive
    .map((item) => ({ name: item.name, distance: player.position.distanceTo(item.position), kind: item.kind }))
    .sort((a, b) => a.distance - b.distance)[0];
  return closest ?? { name: 'Campus', distance: 999, kind: 'interact' };
}

function missionTargetNear(mission: Mission, radius = 5): boolean {
  return world.landmarks.some((landmark) => landmark.name === mission.target && player.position.distanceTo(landmark.position) <= radius)
    || world.interactive.some((item) => item.name === mission.target && player.position.distanceTo(item.position) <= radius);
}

function completeMission(mission: Mission): void {
  if (save.completed.includes(mission.id)) return;
  const oldLevel = currentLevel();
  save.completed.push(mission.id);
  save.xp += mission.xp;
  save.coins += mission.coins;
  const newLevel = currentLevel();
  if (mission.kind === 'collect' || mission.kind === 'secret') {
    const reward = mission.kind === 'secret' ? 'Secret keepsake' : `${mission.target} keepsake`;
    if (save.inventory.length < 24) save.inventory.push(reward);
  }
  if (mission.kind === 'prank') save.trouble = Math.min(5, save.trouble + 1);
  if (mission.kind === 'chase' && save.trouble > 0) save.trouble = Math.max(0, save.trouble - 1);
  if (mission.kind === 'chase') chaseTimer = 0;
  if (mission.kind === 'competition') competitionTimer = 0;
  player.stamina = Math.min(100, player.stamina + 25);
  if (activeMission?.id === mission.id) {
    const next = missions.find((candidate) => !save.completed.includes(candidate.id) && candidate.requiredLevel <= currentLevel());
    activeMission = next ?? null;
  }
  updateSave();
  playJingle();
  notify(`✦ ${mission.title} complete! +${mission.xp} XP · +${mission.coins} coins`);
  if (newLevel > oldLevel) window.setTimeout(() => notify(`LEVEL UP! You are now ${rankForLevel(newLevel)}.`), 1200);
  renderHud();
}

function doAction(): void {
  sound(480, 0.08, 'triangle');
  const nearby = nearestInteractive();
  const nearest = nearestLandmark();
  const target = activeMission;
  if (target && missionTargetNear(target, 7)) {
    if (target.kind === 'chase') {
      if (chaseTimer === 0) {
        save.trouble = Math.max(3, save.trouble);
        chaseTimer = 0.001;
        notify('Playful prefect chase! Keep moving and lose them for a few seconds.');
        updateSave();
      }
      return;
    }
    if (target.kind === 'competition') {
      if (competitionTimer <= 0) {
        competitionTimer = 5;
        notify('Quick school competition! Tap ACTION once more before the timer runs out.');
        return;
      }
      completeMission(target);
      return;
    }
    completeMission(target);
    return;
  }
  if (nearby.distance <= 4.5) {
    if (nearby.name === 'Principal Office' && save.trouble > 0) {
      save.trouble = 0;
      updateSave();
      renderHud();
      notify('Detention challenge complete. Trouble cleared — back to class!');
      sound(392, 0.22, 'triangle');
      return;
    }
    if (nearby.kind === 'prank') {
      save.trouble = Math.min(5, save.trouble + 1);
      notify(`A harmless prank! Trouble level ${save.trouble}/5.`);
    } else {
      notify(`You checked out ${nearby.name}. Find a matching mission to make it count!`);
    }
    const matched = missions.find((mission) => !save.completed.includes(mission.id) && mission.target === nearby.name);
    if (matched && !target) activeMission = matched;
    if (nearby.kind === 'collect' && save.inventory.length < 24) save.inventory.push(`${nearby.name} keepsake`);
    updateSave();
    renderHud();
    return;
  }
  const targetMission = missions.find((mission) => !save.completed.includes(mission.id) && missionTargetNear(mission, 5));
  if (targetMission) {
    activeMission = targetMission;
    completeMission(targetMission);
    return;
  }
  notify(`${nearest.name} · ${Math.round(nearest.distance)}m away. Keep exploring!`);
}

function doJump(): void {
  if (!player.grounded) return;
  player.velocityY = 7.3;
  player.grounded = false;
  jumpQueued = false;
  sound(260, 0.08, 'triangle');
}

function toggleCrouch(): void {
  player.crouching = !player.crouching;
  playerGroup.scale.y = player.crouching ? 0.76 : 1;
  notify(player.crouching ? 'Crouching — nice and sneaky.' : 'Back on your feet!');
}

function triggerEmote(): void {
  playerGroup.rotation.z = -0.3;
  window.setTimeout(() => { playerGroup.rotation.z = 0; }, 300);
  sound(740, 0.16, 'sine');
  notify('You give the campus a confident wave.');
}

function touchMovement(event: PointerEvent): void {
  if (joystickPointer !== event.pointerId) return;
  const dx = event.clientX - joyOrigin.x;
  const dy = event.clientY - joyOrigin.y;
  const length = Math.max(1, Math.hypot(dx, dy));
  const strength = Math.min(48, length) / 48;
  joyAxis = { x: (dx / length) * strength, y: (dy / length) * strength };
  const knob = document.querySelector<HTMLDivElement>('#joy-knob');
  if (knob) knob.style.transform = `translate(${joyAxis.x * 32}px, ${joyAxis.y * 32}px)`;
}

function drawMinimap(canvasId = 'minimap', dimension = 160): void {
  const canvas = document.querySelector<HTMLCanvasElement>(`#${canvasId}`);
  const context = canvas?.getContext('2d');
  if (!canvas || !context) return;
  context.clearRect(0, 0, dimension, dimension);
  context.fillStyle = '#d9e8d5';
  context.beginPath();
  context.arc(dimension / 2, dimension / 2, dimension * 0.48, 0, Math.PI * 2);
  context.fill();
  context.save();
  context.beginPath();
  context.arc(dimension / 2, dimension / 2, dimension * 0.46, 0, Math.PI * 2);
  context.clip();
  context.translate(dimension / 2 - (player.position.x / 120) * dimension, dimension / 2 - ((player.position.z + 4) / 170) * dimension);
  const scale = dimension / 120;
  context.scale(scale, scale);
  context.fillStyle = '#e6b989';
  context.fillRect(-25, -40, 50, 25);
  context.fillStyle = '#bc8661';
  context.fillRect(-43, -30, 14, 17);
  context.fillRect(29, -30, 14, 17);
  context.fillStyle = '#78a97a';
  context.fillRect(-20, 28, 40, 27);
  context.fillStyle = '#9eafb1';
  context.fillRect(-3, -50, 6, 125);
  for (const landmark of world.landmarks) {
    context.fillStyle = landmark.kind === 'secret' ? '#e69959' : landmark.kind === 'building' ? '#785d83' : '#4e9a80';
    context.beginPath();
    context.arc(landmark.position.x, landmark.position.z, 1.5, 0, Math.PI * 2);
    context.fill();
  }
  for (const npc of npcs) {
    context.fillStyle = '#e27068';
    context.beginPath();
    context.arc(npc.actor.position.x, npc.actor.position.z, 1.4, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();
  context.fillStyle = '#e04f68';
  context.beginPath();
  context.arc(dimension / 2, dimension / 2, dimension * 0.035, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = '#fff';
  context.beginPath();
  context.arc(dimension / 2, dimension / 2, dimension * 0.016, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = '#fff';
  context.lineWidth = 2;
  context.beginPath();
  context.arc(dimension / 2, dimension / 2, dimension * 0.48, 0, Math.PI * 2);
  context.stroke();
}

function drawLargeMap(): void {
  drawMinimap('large-map', 320);
}

function populateMenu(): void {
  renderMenu();
  player.position.set(0, 0, 4);
  playerGroup.position.copy(player.position);
  camera.position.set(0, 8, 24);
  camera.lookAt(0, 2, -19);
  startMusic(true);
}

function handleAction(action: string): void {
  if (action === 'play' || action === 'resume') {
    enterGame();
    return;
  }
  if (action === 'continue') {
    enterGame();
    return;
  }
  if (action === 'pause') {
    renderPause();
    return;
  }
  if (action === 'menu') {
    populateMenu();
    return;
  }
  if (action === 'close-modal') {
    closeModal();
    return;
  }
  if (action === 'character') { openCharacter(); return; }
  if (action === 'save-character') {
    const input = document.querySelector<HTMLInputElement>('#name-input');
    if (input?.value.trim()) save.playerName = input.value.trim().slice(0, 18);
    updateSave();
    while (playerGroup.children.length) {
      const child = playerGroup.children[0];
      if (child) playerGroup.remove(child);
    }
    const replacement = createStudent(save.outfit);
    for (const child of [...replacement.children]) playerGroup.add(child.clone());
    closeModal();
    notify(`Looking good, ${save.playerName}!`);
    return;
  }
  if (action === 'settings') { openSettings(); return; }
  if (action === 'achievements') { openAchievements(); return; }
  if (action === 'credits') { openCredits(); return; }
  if (action === 'missions') { openMissions(); return; }
  if (action === 'track-mission') { closeModal(); return; }
  if (action === 'inventory') { openInventory(); return; }
  if (action === 'map') { openMap(); return; }
  if (action === 'interact') { doAction(); return; }
  if (action === 'jump') { jumpQueued = true; doJump(); return; }
  if (action === 'sprint') {
    sprintHeld = !sprintHeld;
    document.querySelector('[data-action="sprint"]')?.classList.toggle('active', sprintHeld);
    return;
  }
  if (action === 'crouch') { toggleCrouch(); return; }
  if (action === 'emote') { triggerEmote(); return; }
}

overlay.addEventListener('click', (event) => {
  const target = event.target as HTMLElement;
  const actionElement = target.closest<HTMLElement>('[data-action]');
  const action = actionElement?.dataset.action;
  if (action) {
    if (!soundContext && menuOpen) sound(587.33, 0.08);
    if (soundContext && musicTimer === 0) startMusic(menuOpen);
    handleAction(action);
  }
  const outfitElement = target.closest<HTMLElement>('[data-outfit]');
  if (outfitElement?.dataset.outfit) {
    save.outfit = Number(outfitElement.dataset.outfit);
    document.querySelectorAll('.outfit-swatch').forEach((swatch) => swatch.classList.remove('selected'));
    outfitElement.classList.add('selected');
    const preview = document.querySelector<HTMLElement>('.preview-person');
    if (preview) preview.className = `preview-person outfit-${save.outfit}`;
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
    const settings = { Low: 0.82, Medium: 1.05, High: 1.45, Ultra: 1.8 } as const;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, settings[target.value as keyof typeof settings] ?? 1.45));
    renderer.shadowMap.enabled = target.value !== 'Low';
    renderer.shadowMap.type = target.value === 'Ultra' ? THREE.PCFShadowMap : THREE.BasicShadowMap;
    updateSave();
  }
});

overlay.addEventListener('pointerdown', (event) => {
  const target = event.target as HTMLElement;
  if (target.closest('#joystick')) {
    event.preventDefault();
    joystickPointer = event.pointerId;
    joyOrigin = { x: event.clientX, y: event.clientY };
    (target.closest('#joystick') as HTMLElement).setPointerCapture(event.pointerId);
    touchMovement(event);
    return;
  }
  if (event.clientX > window.innerWidth * 0.38 && !target.closest('button, input, select, .modal-card, .objective-card, .minimap')) {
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
    player.cameraPitch = THREE.MathUtils.clamp(player.cameraPitch + dy * 0.0025 * save.settings.sensitivity, -0.05, 0.9);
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

window.addEventListener('keydown', (event) => {
  keys.add(event.key.toLowerCase());
  if (event.key === 'Escape' || event.key.toLowerCase() === 'p') {
    if (overlayModal) closeModal();
    else if (gameStarted && !menuOpen) renderPause();
    else if (pauseOpen) enterGame();
  }
  if (event.key.toLowerCase() === 'e') doAction();
  if (event.key === ' ' && gameStarted) doJump();
});
window.addEventListener('keyup', (event) => {
  keys.delete(event.key.toLowerCase());
});
window.addEventListener('blur', () => {
  keys.clear();
  sprintHeld = false;
});

const backListener = App.addListener('backButton', () => {
  if (overlayModal) closeModal();
  else if (gameStarted && !menuOpen) renderPause();
  else populateMenu();
});
void backListener.catch((error: unknown) => console.info('Native back handler is unavailable in browser mode.', error));

const viewportResize = () => {
  const width = window.innerWidth;
  const height = window.innerHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, save.settings.graphics === 'Low' ? 0.82 : 1.65));
};
window.addEventListener('resize', viewportResize);
document.addEventListener('contextmenu', (event) => event.preventDefault());

function updateHud(delta: number): void {
  const stamina = document.querySelector<HTMLDivElement>('#stamina-bar');
  if (stamina) stamina.style.width = `${player.stamina}%`;
  const clockLabel = document.querySelector<HTMLSpanElement>('#clock-label');
  if (clockLabel) {
    dayClock = (dayClock + delta * 0.02) % 24;
    const hour = Math.floor(dayClock);
    const minute = Math.floor((dayClock % 1) * 60);
    clockLabel.textContent = `${String(hour % 12 || 12).padStart(2, '0')}:${String(minute).padStart(2, '0')} ${hour >= 12 ? 'PM' : 'AM'}`;
    if (hour !== lastBellHour) {
      lastBellHour = hour;
      if (hour >= 8 && hour <= 15) {
        sound(880, 0.28);
        window.setTimeout(() => sound(659.25, 0.24), 260);
        notify('School bell! Check the timetable and head to your next activity.');
      }
    }
    const sunIntensity = THREE.MathUtils.clamp(Math.sin(((dayClock - 6) / 12) * Math.PI), 0.12, 1);
    currentSky.copy(nightSky).lerp(daylightSky, sunIntensity);
    world.scene.background = currentSky;
    if (world.scene.fog instanceof THREE.Fog) world.scene.fog.color.copy(currentSky);
    const sun = world.scene.children.find((child): child is THREE.DirectionalLight => child instanceof THREE.DirectionalLight);
    const ambient = world.scene.children.find((child): child is THREE.HemisphereLight => child instanceof THREE.HemisphereLight);
    if (sun) sun.intensity = 0.45 + sunIntensity * 2.7;
    if (ambient) ambient.intensity = 0.55 + sunIntensity * 1.5;
  }
  const actionButton = document.querySelector<HTMLButtonElement>('#action-button');
  const nearby = nearestInteractive();
  if (actionButton) {
    actionButton.classList.toggle('ready', nearby.distance < 5);
    const label = actionButton.querySelector('small');
    if (label) label.textContent = nearby.distance < 5 ? (nearby.kind === 'prank' ? 'PRANK' : 'INTERACT') : 'ACTION';
  }
  const markerTarget = activeMission
    ? world.landmarks.find((landmark) => landmark.name === activeMission?.target)
      ?? world.interactive.find((item) => item.name === activeMission?.target)
    : undefined;
  missionMarker.visible = Boolean(markerTarget) && !menuOpen && !pauseOpen;
  if (markerTarget) {
    missionMarker.position.set(markerTarget.position.x, markerTarget.position.y + 2.4 + Math.sin(performance.now() * 0.003) * 0.22, markerTarget.position.z);
    missionMarker.rotation.y += delta * 0.9;
  }
  if (Math.floor(performance.now() / 1000) % 2 === 0) drawMinimap();
}

function updateNpcs(delta: number): void {
  const troubleActive = save.trouble >= 3;
  for (const [index, npc] of npcs.entries()) {
    const location = npc.actor.position;
    const chasePlayer = troubleActive && (npc.mood === 'prefect' || save.trouble >= 5);
    if (chasePlayer) {
      npc.destination.copy(player.position);
      npc.speed = save.trouble >= 5 ? 2.8 : 2.2;
    } else {
      npc.pause -= delta;
      if (npc.pause <= 0 && location.distanceTo(npc.destination) < 1.3) {
        npc.destination.copy(npcWaypoints[Math.floor(Math.random() * npcWaypoints.length)]!);
        npc.pause = 1.4 + Math.random() * 5;
      }
    }
    const deltaPosition = npc.destination.clone().sub(location);
    deltaPosition.y = 0;
    const distance = deltaPosition.length();
    if (distance > 0.2 && (!npc.pause || chasePlayer)) {
      deltaPosition.normalize();
      const step = Math.min(distance, npc.speed * delta);
      location.addScaledVector(deltaPosition, step);
      npc.actor.rotation.y = Math.atan2(deltaPosition.x, deltaPosition.z);
    }
    npc.phase += delta * (npc.speed + 1);
    npc.actor.position.y = Math.abs(Math.sin(npc.phase)) * 0.05;
    if (chasePlayer && location.distanceTo(player.position) < 2.2) {
      save.trouble = Math.max(0, save.trouble - delta * 0.12);
      const troubleDisplay = document.querySelector('.stars');
      if (troubleDisplay) troubleDisplay.textContent = '★'.repeat(Math.ceil(save.trouble)) + '☆'.repeat(5 - Math.ceil(save.trouble));
    }
    if (index === 0 && chasePlayer) npc.actor.traverse((part) => {
      if (part instanceof THREE.Mesh) (part.material as THREE.MeshStandardMaterial).color.setHex(0x875357);
    });
  }
}

function campusFloorHeight(position: THREE.Vector3, currentHeight: number): number {
  if (position.x >= 18.8 && position.x <= 22.2 && position.z >= -17.9 && position.z <= -9) {
    return THREE.MathUtils.clamp((-position.z - 9) / 8.9, 0, 1) * 4.2;
  }
  if (currentHeight > 2.6 && position.x >= 15 && position.x <= 24.5 && position.z >= -34 && position.z <= -18) return 4.2;
  return 0;
}

function updatePlayer(delta: number): void {
  if (!gameStarted || menuOpen || pauseOpen) return;
  const forward = Number(keys.has('w') || keys.has('arrowup')) + Math.max(0, -joyAxis.y);
  const backward = Number(keys.has('s') || keys.has('arrowdown')) + Math.max(0, joyAxis.y);
  const left = Number(keys.has('a') || keys.has('arrowleft')) + Math.max(0, -joyAxis.x);
  const right = Number(keys.has('d') || keys.has('arrowright')) + Math.max(0, joyAxis.x);
  moveInput.set(right - left, forward - backward);
  if (moveInput.lengthSq() > 1) moveInput.normalize();
  const isSprinting = (sprintHeld || keys.has('shift')) && moveInput.lengthSq() > 0 && player.stamina > 1 && !player.crouching;
  if (isSprinting) player.stamina = Math.max(0, player.stamina - delta * 20);
  else player.stamina = Math.min(100, player.stamina + delta * (player.crouching ? 3 : 11));
  const speed = player.crouching ? 2.15 : isSprinting ? 7.3 : 4.25;
  walkDirection.set(moveInput.x, 0, -moveInput.y);
  walkDirection.applyAxisAngle(new THREE.Vector3(0, 1, 0), player.cameraYaw);
  const targetVelocity = walkDirection.multiplyScalar(speed);
  const smoothing = Math.min(1, delta * (moveInput.lengthSq() ? 9 : 12));
  horizontalVelocity.x = THREE.MathUtils.lerp(horizontalVelocity.x, targetVelocity.x, smoothing);
  horizontalVelocity.z = THREE.MathUtils.lerp(horizontalVelocity.z, targetVelocity.z, smoothing);
  player.speed = horizontalVelocity.length();
  player.position.addScaledVector(horizontalVelocity, delta);
  resolveCollision(player.position, world.blockers);

  if (jumpQueued) doJump();
  const floorHeight = campusFloorHeight(player.position, player.position.y);
  if (!player.grounded) {
    player.velocityY -= 18 * delta;
    player.position.y += player.velocityY * delta;
    if (player.position.y <= floorHeight) {
      player.position.y = floorHeight;
      player.velocityY = 0;
      player.grounded = true;
    }
  } else {
    player.position.y = floorHeight;
    if (activeMission?.kind === 'chase' && chaseTimer > 0) {
      chaseTimer += delta;
      const nearestNpcDistance = Math.min(...npcs.map((npc) => npc.actor.position.distanceTo(player.position)));
      if (chaseTimer > 7 && nearestNpcDistance > 8) completeMission(activeMission);
      else if (chaseTimer > 20) chaseTimer = 0.001;
    }
    if (competitionTimer > 0) {
      competitionTimer = Math.max(0, competitionTimer - delta);
      if (competitionTimer === 0) notify('Competition time ran out. You can try that activity again!');
    }
    if (activeMission?.kind === 'reach' && missionTargetNear(activeMission, 3.8)) completeMission(activeMission);
  }
  playerGroup.position.copy(player.position);
  if (moveInput.lengthSq() > 0.03) {
    player.yaw = Math.atan2(walkDirection.x, walkDirection.z);
    playerGroup.rotation.y = THREE.MathUtils.lerp(playerGroup.rotation.y, player.yaw, Math.min(1, delta * 10));
  }
  const gait = Math.sin(performance.now() * (isSprinting ? 0.017 : 0.011)) * Math.min(0.12, moveInput.length() * 0.12);
  playerGroup.rotation.z = gait;

  cameraTarget.set(player.position.x, player.position.y + (player.crouching ? 1.25 : 1.8), player.position.z);
  const horizontalDistance = 6.7 * Math.cos(player.cameraPitch);
  cameraPosition.set(
    player.position.x + Math.sin(player.cameraYaw) * horizontalDistance,
    player.position.y + 2.2 + 6.7 * Math.sin(player.cameraPitch),
    player.position.z + Math.cos(player.cameraYaw) * horizontalDistance,
  );
  cameraDirection.copy(cameraPosition).sub(cameraTarget);
  raycaster.set(cameraTarget, cameraDirection.clone().normalize());
  const hits = raycaster.intersectObjects(world.scene.children, true).filter((hit) => hit.distance > 0.4);
  const desiredDistance = Math.min(cameraDirection.length(), Math.max(2.4, (hits[0]?.distance ?? cameraDirection.length()) - 0.4));
  cameraPosition.copy(cameraTarget).addScaledVector(cameraDirection.normalize(), desiredDistance);
  camera.position.lerp(cameraPosition, Math.min(1, delta * 6));
  camera.lookAt(cameraTarget);
}

function animate(timestamp?: number): void {
  requestAnimationFrame(animate);
  timer.update(timestamp);
  const delta = Math.min(timer.getDelta(), 0.05);
  updatePlayer(delta);
  updateNpcs(delta);
  if (gameStarted && !menuOpen && !pauseOpen) updateHud(delta);
  lastAutoSave += delta;
  if (lastAutoSave > 18) {
    lastAutoSave = 0;
    if (gameStarted && !menuOpen && !pauseOpen) {
      // Location and dynamic progress persist without turning transient camera state into a save format.
      save.settings.graphics ||= 'High';
      updateSave();
    }
  }
  renderer.render(world.scene, camera);
}

const initialMission = missions[0];
if (initialMission && !save.completed.includes(initialMission.id)) activeMission = initialMission;
if (save.completed.length > 0) activeMission = missions.find((mission) => !save.completed.includes(mission.id) && mission.requiredLevel <= currentLevel()) ?? null;
if (navigator.vibrate) document.addEventListener('pointerdown', () => navigator.vibrate?.(8), { once: true, passive: true });
populateMenu();
applyControlSettings();
viewportResize();
animate();

// Keep compiled output trees free of unbounded animation loops when the page is backgrounded.
document.addEventListener('visibilitychange', () => {
  if (document.hidden && gameStarted && !menuOpen) {
    updateSave();
    renderPause();
  }
});
