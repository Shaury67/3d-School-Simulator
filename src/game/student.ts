import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Shapes } from './geometry';

const soft = new RoundedBoxGeometry(1, 1, 1, 1, 0.22);
const navy = 0x253350,
  white = 0xfff5dc,
  ink = 0x1b1d36;
const jackets = [0x266be8, 0xf04870, 0x17a589, 0xff8a2b, 0x8656eb];
const shadow = new T.Mesh(
  new T.CircleGeometry(0.52, 20),
  new T.MeshBasicMaterial({ color: 0x142442, transparent: true, opacity: 0.26, depthWrite: false }),
);
shadow.rotation.x = -Math.PI / 2;
shadow.position.y = 0.025;

function createSkateboard(): T.Group {
  const board = new T.Group();
  board.name = 'skateboard';
  board.visible = false;
  const s = new Shapes();
  s.piece(soft, 0xff4978, 0, 0.14, 0, 0.48, 0.07, 1.38);
  s.piece(soft, 0xffde3b, 0, 0.175, 0, 0.36, 0.02, 1.05);
  s.box(0, 0.09, 0.42, 0.38, 0.06, 0.08, 0x3b4d6b);
  s.box(0, 0.09, -0.42, 0.38, 0.06, 0.08, 0x3b4d6b);
  const wheelGeo = new T.CylinderGeometry(0.08, 0.08, 0.08, 10);
  for (const x of [-0.22, 0.22]) {
    for (const z of [-0.42, 0.42]) {
      s.piece(wheelGeo, 0x35e6d8, x, 0.08, z, 1, 1, 1, Math.PI / 2);
    }
  }
  wheelGeo.dispose();
  s.bake(board, false);
  return board;
}

function createDizzyStars(): T.Group {
  const halo = new T.Group();
  halo.name = 'dizzy';
  halo.position.y = 2.68;
  halo.visible = false;
  const mat = new T.MeshBasicMaterial({ color: 0xffdf36 });
  const geo = new T.OctahedronGeometry(0.11, 0);
  for (let i = 0; i < 4; i++) {
    const star = new T.Mesh(geo, mat);
    const a = (i * Math.PI) / 2;
    star.position.set(Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42);
    halo.add(star);
  }
  return halo;
}

export function createStudent(outfit: number, scale = 1, variant = 0) {
  const actor = new T.Group();
  actor.scale.setScalar(scale);
  const body = new T.Group();
  body.name = 'body';
  actor.add(body, shadow.clone());
  const s = new Shapes();
  const jacket = jackets[outfit % 5]!;
  const skin = [0xffbc85, 0xba6f4a, 0xffd19d, 0xdf9767][variant % 4]!;
  const hair = [0x3d2433, 0x201c2f, 0x99422b, 0x57322b][variant % 4]!;
  const bag = variant === 1 ? 0xeb3f49 : [0xffaa18, 0x4ee0c1, 0xef5444, 0x5687f5][variant % 4]!;
  const round = (x: number, y: number, z: number, w: number, h: number, d: number, c: number, angle = 0) =>
    s.piece(soft, c, x, y, z, w, h, d, angle);

  round(0, 0.84, 0, 0.55, 0.3, 0.37, navy);
  round(0, 1.19, 0, 0.65, 0.72, 0.43, jacket);
  round(0, 0.91, 0, 0.66, 0.07, 0.44, white);
  s.box(0, 1.22, 0.22, 0.032, 0.54, 0.022, white);
  round(0, 1.32, 0.232, 0.095, 0.26, 0.03, variant === 1 ? 0xffd236 : 0xff5a52);
  round(0, 1.5, 0, 0.47, 0.14, 0.47, white);
  if (variant === 1) {
    round(-0.17, 1.35, 0.23, 0.14, 0.14, 0.035, 0xffd93b);
    round(-0.17, 1.35, 0.248, 0.07, 0.07, 0.02, 0xeb3f49);
  }

  round(0, 1.19, -0.285, 0.62, 0.74, 0.34, ink);
  round(0, 1.2, -0.31, 0.59, 0.69, 0.35, bag);
  round(0, 1.08, -0.47, 0.5, 0.3, 0.13, 0xc45323);
  round(0, 1.06, -0.49, 0.49, 0.24, 0.12, bag);
  round(0, 1.37, -0.49, 0.17, 0.12, 0.025, white);
  s.box(0, 1.37, -0.505, 0.1, 0.04, 0.02, navy);

  round(0, 1.84, 0, 0.72, 0.72, 0.66, skin);
  round(0, 2.105, -0.05, 0.79, 0.39, 0.74, hair);
  round(0, 1.89, -0.23, 0.75, 0.42, 0.32, hair);
  for (const side of [-1, 1]) {
    round(side * 0.238, 1.3, 0.197, 0.085, 0.48, 0.075, navy, side * 0.1);
    s.oval(side * 0.36, 1.8, 0, 0.075, 0.108, 0.074, skin);
    round(side * 0.15, 1.84, 0.335, 0.076, 0.12, 0.036, ink);
    round(side * 0.15, 1.864, 0.356, 0.028, 0.032, 0.012, white);
    round(side * 0.15, 1.954, 0.337, 0.124, 0.032, 0.03, hair, side * (variant === 1 ? -0.18 : 0.12));
    round(side * 0.33, 1.975, 0.1, 0.098, 0.235, 0.31, hair);
    s.oval(side * 0.24, 1.763, 0.315, 0.075, 0.036, 0.02, 0xf77e61);
    round(side * 0.055, 1.714, 0.335, 0.075, 0.025, 0.015, hair, side * 0.3);
  }
  for (let i = 0; i < 3; i++) round(-0.225 + i * 0.2, 2.07 + i * 0.03, 0.29, 0.24, 0.215, 0.18, hair, 0.32);

  if (variant === 0 || variant === 1 || variant === 5) {
    const cap = variant === 1 ? 0xeb3b48 : jacket;
    s.oval(0, 2.237, -0.025, 0.454, 0.252, 0.439, cap);
    round(0, 2.23, 0.345, 0.82, 0.075, 0.45, cap);
    round(0, 2.342, 0.36, 0.184, 0.108, 0.03, variant === 1 ? 0xffdf36 : white);
    round(0, 2.483, -0.03, 0.1, 0.06, 0.1, cap);
  } else if (variant % 2) {
    s.oval(0, 2.225, -0.36, 0.286, 0.305, 0.253, hair);
    round(0, 2.26, -0.25, 0.14, 0.14, 0.08, 0xffde3b);
  }
  s.bake(body);

  for (const side of [-1, 1]) {
    const leg = new T.Group(),
      arm = new T.Group();
    leg.name = 'leg' + side;
    arm.name = 'arm' + side;
    leg.position.set(side * 0.16, 0.835, 0);
    arm.position.set(side * 0.39, 1.4, 0);
    round(0, -0.31, 0, 0.26, 0.68, 0.3, navy);
    round(0, -0.68, 0.057, 0.29, 0.22, 0.46, jacket);
    round(0, -0.77, 0.066, 0.31, 0.108, 0.48, white);
    round(0, -0.678, 0.2, 0.29, 0.143, 0.2, white);
    s.bake(leg);
    round(0, -0.17, 0, 0.203, 0.535, 0.28, white);
    round(0, -0.356, 0, 0.214, 0.086, 0.284, jacket);
    round(0, -0.526, 0, 0.187, 0.236, 0.215, skin);
    arm.rotation.z = side * 0.12;
    s.bake(arm);
    body.add(leg, arm);
  }

  if (variant === 0) actor.add(createSkateboard());
  actor.add(createDizzyStars());
  return actor;
}

// Cache the joint lookup once for each actor to avoid walking the scene tree during every pose.
function joints(actor: T.Group) {
  const body = actor.children[0]!;
  return {
    body,
    board: actor.getObjectByName('skateboard'),
    dizzy: actor.getObjectByName('dizzy'),
    limbs: [-1, 1].map((side) => ({
      side,
      arm: body.getObjectByName('arm' + side)!,
      leg: body.getObjectByName('leg' + side)!,
    })),
  };
}
const skeletons = new WeakMap<T.Group, ReturnType<typeof joints>>();

export function pose(
  actor: T.Group,
  phase: number,
  stride: number,
  air = false,
  wave = 0,
  options?: { skating?: boolean; stunned?: number; crouching?: boolean; idleTime?: number },
) {
  let rig = skeletons.get(actor);
  if (!rig) {
    rig = joints(actor);
    skeletons.set(actor, rig);
  }
  const { body, board, dizzy, limbs } = rig;
  const skating = options?.skating ?? false;
  const stunned = options?.stunned ?? 0;
  const crouching = options?.crouching ?? false;
  const idleTime = options?.idleTime ?? 0;

  if (board) board.visible = skating;

  if (dizzy) {
    dizzy.visible = stunned > 0;
    if (stunned > 0) dizzy.rotation.y = stunned * 5.2;
  }

  const swing = Math.sin(phase) * stride;
  const breathe = stride < 0.08 && !air ? Math.sin(idleTime * 2.8) * 0.018 : 0;
  body.position.y =
    (skating ? 0.18 : 0) + Math.abs(Math.cos(phase)) * (skating ? 0.018 : 0.068) * stride + breathe;
  body.rotation.x = crouching ? 0.24 : skating ? 0.06 : stride * 0.095;
  body.rotation.z = stunned > 0 ? Math.sin(stunned * 15) * 0.14 : skating ? Math.sin(phase * 0.5) * 0.06 : 0;

  for (const { side, arm, leg } of limbs) {
    if (skating) {
      arm.rotation.x = air ? -0.9 : side * 0.22;
      arm.rotation.z =
        side * (air ? 0.95 : 0.42) + (side === 1 && wave > 0 ? 2.1 + 0.35 * Math.sin(wave * 19) : 0);
      leg.rotation.x = side * 0.18;
    } else if (stunned > 0) {
      arm.rotation.x = -0.6 + Math.sin(stunned * 14 + side) * 0.4;
      arm.rotation.z = side * 0.55;
      leg.rotation.x = 0;
    } else {
      arm.rotation.x = air ? -0.88 : crouching ? -0.35 + side * swing * 0.45 : side * swing * 0.72;
      arm.rotation.z =
        side * (air ? 0.88 : 0.13) + (side === 1 && wave > 0 ? 2.4 + 0.35 * Math.sin(wave * 19) : 0);
      leg.rotation.x = air ? side * 0.65 : -side * swing * (crouching ? 0.55 : 0.82);
    }
  }
  actor.children[1]!.visible = !air;
}
