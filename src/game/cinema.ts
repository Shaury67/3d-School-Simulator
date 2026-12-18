import * as T from 'three';
import type { SchoolWorld } from './world';
import { roomX, rooms, upstairsY, type Episode } from './bell';
import { pose } from './student';

type Point = [number, number, number];
type Shot = {
  label: string;
  text: string;
  seconds: number;
  from: Point;
  to: Point;
  focus: Point;
  room?: number;
  actor?: 'patrol' | 'reveal' | 'surprise' | 'bow' | 'student';
  item?: number;
  sound?: number;
};

export const opening: Shot[] = [
  {
    label: 'THE BELL CLUB  /  08:14',
    text: 'Festival morning. One ring of the golden bell will start the show.',
    seconds: 3.9,
    from: [-7, 11, 16],
    to: [3, 5, 7],
    focus: [0, 6.2, -15],
    sound: 660,
  },
  {
    label: 'TROPHY GALLERY  /  08:15',
    text: 'Mira: The bell just vanished from its stand!',
    seconds: 3.4,
    from: [2, 2.2, -25],
    to: [0.2, 1.65, -27],
    focus: [0, 1.65, -30],
    room: 4,
    item: 5,
    actor: 'reveal',
    sound: 350,
  },
  {
    label: 'MR PIKE  /  DEPUTY HEAD',
    text: 'No festival until I find that bell. Nobody past these stairs!',
    seconds: 4,
    from: [1.35, 1.89, -24],
    to: [0.3, 2.28, -26.6],
    focus: [0, 1.95, -30],
    room: 2,
    actor: 'patrol',
    sound: 185,
  },
  {
    label: 'MIRA  /  BELL CLUB',
    text: 'Take the east stairs. Sneak past Pike, or toss a paper plane to distract him.',
    seconds: 4.7,
    from: [12, 4, 5],
    to: [19, 2.4, -3],
    focus: [20.5, 3.6, -13.8],
    sound: 523,
  },
];
export function setupShot(e: Episode): Shot[] {
  return [
    {
      label: 'CHAPTER ' + (e.id - 60) + '  /  ' + rooms[e.station]!.toUpperCase(),
      text: 'Mira: ' + e.brief,
      seconds: 4.8,
      room: e.station,
      item: e.id - 61,
      from: [-1.4, 2.8, -23.9],
      to: [1, 2, -26.3],
      focus: [0, 1.75, -30],
      sound: 435,
    },
  ];
}
export function revealShots(e: Episode): Shot[] {
  return [
    {
      label: 'THE BELL CLUB  /  ' + e.title.toUpperCase(),
      text: e.twist,
      seconds: 3.65,
      room: e.station,
      item: e.id === 65 ? 5 : e.id - 61,
      actor: e.id === 62 || e.id === 66 ? 'bow' : 'surprise',
      from: [-1.2, 2.18, -24.6],
      to: [1, 1.65, -25.6],
      focus: [0, 1.75, -30],
      sound: e.id === 64 ? 295 : 540,
    },
    {
      label: e.id === 66 ? 'CASE CLOSED  /  FESTIVAL DAY' : 'CLUE ' + (e.id - 60) + '  /  06',
      text: e.line,
      seconds: 4,
      room: e.station,
      actor: e.id === 66 ? 'bow' : 'patrol',
      from: [-1.6, 2.55, -24.55],
      to: [0.36, 2.22, -25.2],
      focus: [0, 1.97, -30],
      sound: e.id === 66 ? 785 : 250,
    },
  ];
}
export function schoolMoment(id: number): Shot[] {
  const scenes: Record<number, [string, string, Point, Point, Point]> = {
    1: [
      'FIRST DAY',
      'Mira: You’re in! Look for the Bell Club on the second floor.',
      [2, 2.6, -3],
      [-2, 1.85, -4],
      [0, 1.5, -8],
    ],
    4: [
      'LUNCH BREAK',
      'The board says free pizza. The lunch queue just tripled.',
      [-35, 2.8, -17],
      [-33, 2, -19],
      [-34, 2.4, -27],
    ],
    5: ['FOAM ALERT', 'The garden fountain is officially a bubble bath.', [-6, 4, 35], [5, 2.4, 36], [0, 1.7, 43]],
    10: [
      'COMPUTER CLUB',
      'The frog dance club has its first meeting in three… two…',
      [1.5, 2.7, -21],
      [-1.25, 2.5, -23],
      [0, 2.8, -28],
    ],
    54: ['ROBOTICS LAB', 'Every desk just joined the dance party.', [11, 2.5, -58], [13, 2, -60], [12, 2.1, -69]],
    60: [
      'FESTIVAL COURT',
      'One borrowed prism. Seven colours. A very surprised audience.',
      [-7, 5, -74],
      [5, 3, -74],
      [0, 3, -82],
    ],
  };
  const v = scenes[id];
  return v
    ? [{ label: v[0], text: v[1], from: v[2], to: v[3], focus: v[4], seconds: 3.6, actor: 'student', sound: 587 }]
    : [];
}

// Real-time scene direction. No new renderer, downloaded video or wall-clock callbacks.
export function direct(
  shots: Shot[],
  world: SchoolWorld,
  camera: T.PerspectiveCamera,
  overlay: HTMLElement,
  student: T.Group,
  tone: (hz: number, duration: number, type: OscillatorType, end: number) => void,
  onEnd: () => void,
) {
  const { pike, cone, prop, costume, interior, showProp } = world.upper;
  const panel = document.createElement('div');
  panel.className = 'movie';
  panel.innerHTML =
    '<header><strong></strong><button aria-label="Skip cutscene" class="skip">SKIP ▸▸</button></header><footer><p aria-live="polite"></p><button class="next">NEXT ›</button></footer><i></i>';
  overlay.append(panel);
  overlay.classList.add('watching');
  const title = panel.querySelector('strong')!,
    caption = panel.querySelector('p')!,
    next = panel.querySelector<HTMLButtonElement>('.next')!,
    bar = panel.querySelector('i')!;
  let index = 0,
    time = 0,
    ended = false;
  const eye = new T.Vector3(),
    end = new T.Vector3(),
    focus = new T.Vector3();
  const begin = () => {
    const shot = shots[index]!;
    const indoors = shot.room !== undefined;
    const offset = indoors ? roomX(shot.room!) : 0,
      base = indoors ? upstairsY : 0;
    eye.set(...shot.from);
    end.set(...shot.to);
    focus.set(...shot.focus);
    for (const p of [eye, end, focus]) {
      p.x += offset;
      p.y += base;
    }
    title.textContent = shot.label;
    caption.textContent = shot.text;
    next.textContent = index === shots.length - 1 ? 'PLAY ▸' : 'NEXT ›';
    interior.visible = indoors;
    cone.visible = false;
    world.upper.silhouette.visible = shot.item === 1 && shot.actor === 'bow';
    student.visible = shot.actor === 'student';
    pike.visible = indoors && !!shot.actor && shot.actor !== 'reveal';
    costume.visible = shot.actor === 'bow';
    showProp(shot.item ?? -1);
    prop.scale.setScalar(shot.actor === 'surprise' ? 1.24 : 1);
    if (shot.item === 3 && shot.actor === 'surprise') tone(530, 0.32, 'sawtooth', 240);
    if (shot.item === 0 && shot.actor === 'surprise') tone(280, 0.25, 'square', 105);
    if (shot.sound) tone(shot.sound, 0.44, 'triangle', shot.sound * (index % 2 ? 0.68 : 1.6));
    camera.fov = indoors ? 47 : 52;
    camera.updateProjectionMatrix();
  };
  const finish = () => {
    if (ended) return;
    ended = true;
    panel.remove();
    overlay.classList.remove('watching');
    showProp(-1);
    prop.scale.setScalar(1);
    costume.visible = false;
    world.upper.silhouette.visible = false;
    pike.rotation.set(0, 0, 0);
    pike.visible = true;
    onEnd();
  };
  function advance() {
    if (ended) return;
    if (++index >= shots.length) {
      finish();
      return;
    }
    time = 0;
    begin();
    draw(0);
  }
  function draw(dt: number) {
    if (ended) return;
    time += dt;
    const shot = shots[index]!;
    if (time >= shot.seconds) {
      advance();
      return;
    }
    const t = time / shot.seconds,
      u = t * t * (3 - 2 * t);
    bar.style.transform = 'scaleX(' + (index + t) / shots.length + ')';
    camera.position.lerpVectors(eye, end, u);
    camera.lookAt(focus);
    if (shot.room !== undefined) {
      const x = roomX(shot.room);
      const jump = shot.actor === 'surprise' ? Math.max(0, Math.sin((t - 0.25) * Math.PI * 3)) * 0.48 : 0;
      const bow = shot.actor === 'bow';
      const stroll = shot.actor === 'patrol';
      const lift =
        shot.actor === 'reveal'
          ? Math.pow(t, 5) * 5
          : shot.item === 2 && shot.actor === 'surprise'
            ? Math.sin(t * Math.PI) * 1.04
            : 0;
      prop.position.set(x + (shot.actor === 'surprise' ? -1 : 0), 1.64 + Math.sin(time * 3) * 0.13 + lift, -29.65);
      prop.rotation.set(0, 0.38 * Math.sin(time * 2), 0.08 * Math.sin(time * 4));
      pike.position.set(x + (prop.visible ? 1 : 0), jump, stroll ? -31.3 + u * 1.6 : -30.35);
      pike.rotation.y = prop.visible ? -0.68 : Math.sin(time * 2) * 0.14;
      pike.rotation.x = bow ? Math.sin(t * Math.PI) * 0.63 : 0;
      pose(pike, time * 6, stroll && t < 0.8 ? 0.55 : 0, jump > 0, stroll && t > 0.55 ? time : 0, {
        idleTime: time,
      });
    }
  }
  panel.querySelector('button.skip')!.addEventListener('click', finish);
  next.addEventListener('click', advance);
  begin();
  draw(0);
  return { finish, advance, draw };
}
