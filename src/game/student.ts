import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Shapes } from './geometry';

const soft = new RoundedBoxGeometry(1, 1, 1, 1, 0.22);
const navy = 0x253350,
  white = 0xfff5dc,
  ink = 0x23203a;
const jackets = [0x2360ce, 0xe44c68, 0x159479, 0xff8632, 0x7953de];
const shadow = new T.Mesh(
  new T.CircleGeometry(0.48, 18),
  new T.MeshBasicMaterial({ color: 0x192a49, transparent: true, opacity: 0.22, depthWrite: false }),
);
shadow.rotation.x = -Math.PI / 2;
shadow.position.y = 0.025;

export function createStudent(outfit: number, scale = 1, variant = 0) {
  const actor = new T.Group();
  actor.scale.setScalar(scale);
  const body = new T.Group();
  body.name = 'body';
  actor.add(body, shadow.clone());
  const s = new Shapes();
  const jacket = jackets[outfit % 5]!;
  const skin = [0xffb880, 0xb86c48, 0xffcd97, 0xdc9263][variant % 4]!;
  const hair = [0x402635, 0x231f31, 0x95412b, 0x55312b][variant % 4]!;
  const bag = variant === 1 ? 0xe94049 : [0xffa215, 0x56dabb, 0xea5443, 0x5785ef][variant % 4]!;
  const round = (x: number, y: number, z: number, w: number, h: number, d: number, c: number, angle = 0) =>
    s.piece(soft, c, x, y, z, w, h, d, angle);
  round(0, 0.84, 0, 0.55, 0.3, 0.37, navy);
  round(0, 1.19, 0, 0.65, 0.72, 0.43, jacket);
  round(0, 0.91, 0, 0.66, 0.07, 0.44, white);
  s.box(0, 1.22, 0.22, 0.025, 0.56, 0.02, white);
  round(0, 1.5, 0, 0.47, 0.14, 0.47, white);
  // Book bag, front pocket, piping and stitched badge.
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
    round(side * 0.15, 1.84, 0.335, 0.07, 0.114, 0.035, ink);
    round(side * 0.15, 1.862, 0.354, 0.024, 0.028, 0.012, white);
    round(side * 0.15, 1.949, 0.337, 0.118, 0.029, 0.03, hair, side * 0.12);
    round(side * 0.33, 1.975, 0.1, 0.098, 0.235, 0.31, hair);
    s.oval(side * 0.24, 1.763, 0.315, 0.07, 0.032, 0.02, 0xf78161);
    round(side * 0.055, 1.714, 0.335, 0.072, 0.024, 0.015, hair, side * 0.3);
  }
  for (let i = 0; i < 3; i++) round(-0.225 + i * 0.2, 2.07 + i * 0.03, 0.29, 0.24, 0.215, 0.18, hair, 0.32);
  if (variant === 0 || variant === 1 || variant === 5) {
    const cap = variant === 1 ? 0xe94049 : jacket;
    s.oval(0, 2.237, -0.025, 0.454, 0.252, 0.439, cap);
    round(0, 2.23, 0.345, 0.82, 0.075, 0.45, cap);
    round(0, 2.342, 0.36, 0.184, 0.108, 0.03, white);
    round(0, 2.483, -0.03, 0.1, 0.06, 0.1, cap);
  } else if (variant % 2) s.oval(0, 2.225, -0.36, 0.286, 0.305, 0.253, hair);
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
  return actor;
}

export function pose(actor: T.Group, phase: number, stride: number, air = false, wave = 0) {
  const body = actor.children[0]!;
  const swing = Math.sin(phase) * stride;
  body.position.y = Math.abs(Math.cos(phase)) * 0.062 * stride;
  body.rotation.x = stride * 0.09;
  for (const side of [-1, 1]) {
    const arm = body.getObjectByName('arm' + side)!;
    arm.rotation.x = air ? -0.85 : side * swing * 0.71;
    arm.rotation.z = side * (air ? 0.84 : 0.12) + (side === 1 && wave > 0 ? 2.4 + 0.35 * Math.sin(wave * 19) : 0);
    body.getObjectByName('leg' + side)!.rotation.x = air ? side * 0.65 : -side * swing * 0.8;
  }
  actor.children[1]!.visible = !air;
}
