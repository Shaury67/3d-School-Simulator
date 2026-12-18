import * as T from 'three';
import { Shapes } from './geometry';
import { rooms, roomX, upstairsY as y } from './bell';
import type { Blocker, Landmark } from './world';
import { createStudent } from './student';

const ink = 0x192445,
  cream = 0xfff1d8,
  gold = 0xffbd36,
  wood = 0xad5944,
  white = 0xfffcf0;
const palette = [0xc53951, 0x834db0, 0x235477, 0x148c8a, 0x3251a8];
type Sign = (
  parent: T.Object3D,
  text: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  bg?: string,
) => void;

export function createUpper(scene: T.Scene, blocks: Blocker[], landmarks: Landmark[], sign: Sign) {
  const interior = new T.Group();
  interior.position.y = y;
  scene.add(interior);
  const s = new Shapes(true),
    { box, oval, cylinder } = s;
  const solid = (x: number, z: number, width: number, depth: number, h: number, bottom = 0) => {
    blocks.push({ x, z, width, depth, top: y + bottom + h, bottom: y + bottom });
  };
  const wall = (x: number, z: number, w: number, d: number, c: number) => {
    solid(x, z, w, d, 4.95);
    box(x, 2.47, z, w, 4.94, d, c);
  };
  // Continuous landing, open only above the existing stair flight.
  box(0, -0.2, -20.5, 49.8, 0.4, 4.2, 0xffdb97);
  solid(0, -20.5, 49.8, 4.2, 0.4, -0.4);
  for (const side of [-1, 1]) wall(side * 24.52, -26.35, 0.38, 15.9, cream);
  wall(0, -34.23, 49.2, 0.4, ink);
  wall(-2.79, -18.48, 43.5, 0.22, 0x365382);
  wall(23.62, -18.48, 1.8, 0.22, 0x365382);
  solid(0, -26.3, 49.8, 16, 0.4, 4.83);
  box(0, 4.88, -26.3, 49.8, 0.13, 16, 0xe8d2ba);
  box(0, 0.02, -20.58, 48, 0.04, 2.84, 0xb03751);
  for (const f of [-1, 1]) box(0, 0.045, -20.58 + 1.28 * f, 48, 0.015, 0.1, gold);
  for (let j = -5; j <= 4; j++) {
    const x = j * 4;
    box(x, 2.6, -18.64, 3.3, 2.78, 0.15, ink);
    box(x, 2.6, -18.76, 3.04, 2.54, 0.12, 0x9ce4ff);
    box(x, 2.6, -18.84, 0.1, 2.56, 0.08, cream);
    box(x, 3, -18.84, 3.16, 0.1, 0.08, cream);
    box(x, 1.24, -18.9, 3.55, 0.2, 0.53, wood);
    box(x, 4.68, -20.5, 2.7, 0.22, 0.9, ink);
    box(x, 4.53, -20.5, 2.44, 0.12, 0.67, 0xfffbed);
    box(x, 0.057, -20.56, 0.45, 0.015, 0.45, gold, 0, 0, 0.785);
  }
  sign(interior, '2F   •   BELL CLUB', 20.6, 4.07, -19.1, 5, 1.05, '#963656');
  const disc = (x: number, h: number, z: number, r: number, c: number) =>
    cylinder(x, h, z, r, 0.12, c, Math.PI / 2);
  for (const [i, name] of rooms.entries()) {
    const x = roomX(i),
      tint = palette[i]!;
    landmarks.push({ name, position: new T.Vector3(x, y, -29), kind: 'building' });
    box(x, -0.044, -28.33, 9.5, 0.088, 11.48, 0xe7b67e);
    for (let n = 0; n < 11; n++) box(x, 0.004, -23.2 - n, 9.44, 0.01, 0.035, 0xb87653);
    box(x, 0.018, -28.32, 3.78, 0.032, 10.9, tint);
    for (const f of [-1, 1]) box(x + f * 1.68, 0.043, -28.32, 0.065, 0.018, 10.74, gold);
    if (i > 0) wall(x - 4.75, -28.35, 0.32, 11.54, cream);
    for (const f of [-1, 1]) {
      const half = x + f * 3.29;
      wall(half, -22.72, 2.95, 0.37, tint);
      box(half, 0.34, -22.48, 2.95, 0.68, 0.16, ink);
      box(x + f * 1.86, 1.97, -22.45, 0.22, 3.93, 0.27, gold);
      box(half, 2.38, -22.42, 1.52, 1.9, 0.19, cream);
      box(half, 2.38, -22.29, 1.29, 1.64, 0.12, ink);
      disc(half, 2.47, -22.18, 0.43, tint);
      box(half, 2.47, -22.1, 0.42, 0.42, 0.08, gold, 0.785);
      box(half, 1.83, -22.16, 0.8, 0.08, 0.08, cream);
      const sx = x + f * 4.47;
      box(sx, 1.02, -28.31, 0.1, 2.04, 10.86, tint);
      box(sx, 2.02, -28.31, 0.2, 0.12, 10.86, gold);
      for (let k = 0; k < 3; k++) {
        const pz = -24.95 - 3 * k;
        box(sx - f * 0.07, 3.22, pz, 0.18, 1.86, 2.25, ink);
        box(sx - f * 0.18, 3.22, pz, 0.1, 1.6, 1.97, i === 0 ? 0x803048 : 0x89caf0);
        for (const v of [-1, 1]) box(sx - f * 0.28, 3.22, pz + v * 0.91, 0.18, 1.98, 0.25, tint);
        box(x + f * 2.1, 4.62, pz, 1.14, 0.28, 1.7, ink);
        box(x + f * 2.1, 4.45, pz, 0.93, 0.08, 1.49, 0xfff6c9);
      }
      // Shelves, theatre stalls and studio benches leave a clear centre aisle.
      const dx = x + f * 3.2;
      for (let j = 0; j < 3; j++) {
        const z = -25.22 - j * 2.71;
        solid(dx, z, 2.05, 1.57, 1.95);
        box(dx, 0.25, z, 2, 0.44, 1.42, ink);
        if (i === 0) {
          for (const b of [-0.5, 0.5]) {
            box(dx + b, 0.68, z, 0.94, 0.45, 1.24, 0xde4454);
            box(dx + b, 1.25, z + 0.55, 0.91, 1.35, 0.27, 0xaa2546);
            box(dx + b, 1.83, z + 0.53, 0.92, 0.15, 0.3, gold);
          }
          continue;
        }
        box(dx, 0.76, z, 1.87, 0.76, 1.34, wood);
        box(dx, 1.19, z, 2.02, 0.14, 1.53, gold);
        box(dx, 0.78, z + 0.68, 1.39, 0.38, 0.09, ink);
        box(dx, 0.8, z + 0.76, 0.5, 0.085, 0.12, gold);
        if (i === 1) {
          cylinder(dx, 1.57, z, 0.11, 0.72, ink);
          oval(dx, 1.97, z, 0.41, 0.49, 0.42, cream);
          cylinder(dx, 2.28, z, 0.63, 0.12, ink);
          cylinder(dx, 2.59, z, 0.4, 0.66, palette[j]!);
          cylinder(dx, 2.39, z, 0.415, 0.11, gold);
        } else if (i === 2) {
          for (let k = -1; k <= 1; k++) {
            cylinder(dx + k * 0.5, 1.44, z, 0.23, 0.4, ink);
            cylinder(dx + k * 0.5, 1.79, z, 0.14, 0.7, 0x8af6ea);
            cylinder(dx + k * 0.5, 2.11, z, 0.2, 0.1, gold);
          }
        } else if (i === 3) {
          box(dx, 1.95, z, 1.39, 1.4, 0.76, ink);
          disc(dx, 1.84, z + 0.4, 0.45, 0x44568b);
          disc(dx, 1.84, z + 0.47, 0.22, ink);
          for (let k = 0; k < 4; k++)
            box(dx - 0.36 + k * 0.24, 2.42, z + 0.41, 0.13, 0.08, 0.09, k < 3 ? 0x59f5bc : 0xff5b77);
        } else {
          const metal = [gold, 0xe4e6f6, 0xe79247][j]!;
          cylinder(dx, 1.4, z, 0.44, 0.3, ink);
          cylinder(dx, 1.86, z, 0.11, 0.75, metal);
          oval(dx, 2.31, z, 0.44, 0.52, 0.44, metal);
          cylinder(dx, 2.59, z, 0.47, 0.15, metal);
          for (const side of [-1, 1]) oval(dx + side * 0.44, 2.41, z, 0.17, 0.22, 0.1, metal);
        }
      }
    }
    box(x, 4.18, -22.67, 3.9, 1.3, 0.54, tint);
    sign(interior, name, x, 4.04, -22.32, 4.85, 1.14, '#202749');
    box(x, 2.42, -33.94, 9.39, 4.81, 0.18, tint);
    if (i === 0) {
      box(x, 2.5, -33.77, 7, 3.89, 0.2, ink);
      box(x, 2.5, -33.6, 6.7, 3.54, 0.19, cream);
      for (const f of [-1, 1])
        for (let j = 0; j < 5; j++)
          cylinder(x + f * (3.09 + j * 0.31), 2.41, -33.46, 0.25, 4.84, j % 2 ? 0xab153b : 0xe63857);
      for (let k = -4; k <= 4; k++) oval(x + k * 0.85, 4.45, -33.12, 0.7, 0.46, 0.31, 0xbc1b43);
      sign(interior, 'BELL CLUB PRESENTS', x, 3.39, -33.47, 5.1, 0.82);
    } else if (i === 2) {
      disc(x, 2.5, -33.73, 2.15, ink);
      disc(x, 2.5, -33.59, 1.98, gold);
      disc(x, 2.5, -33.46, 1.8, cream);
      for (let k = 0; k < 12; k++) {
        const a = (k * Math.PI) / 6;
        box(x + 1.51 * Math.sin(a), 2.5 + 1.51 * Math.cos(a), -33.35, 0.11, 0.34, 0.08, ink, -a);
      }
      box(x - 0.46, 2.26, -33.27, 1.04, 0.15, 0.1, ink, 0.47);
      box(x + 0.67, 2.5, -33.22, 1.37, 0.13, 0.09, ink);
      disc(x, 2.5, -33.14, 0.2, 0xee5051);
    } else {
      const label = i === 1 ? 'WARDROBE  •  02' : i === 3 ? 'ON AIR' : 'HALL OF FAME';
      sign(interior, label, x, 3.48, -33.74, 6, 1.35, i === 3 ? '#b91938' : '#232449');
      for (let k = -4; k <= 4; k++) {
        const h = 0.7 + Math.sin(k * 2) * 0.52;
        box(x + k * 0.6, 1.24, -33.72, 0.32, h + 0.55, 0.21, k % 2 ? cream : gold);
      }
    }
  }
  s.bake(interior);
  // Pike has his own silhouette, round spectacles, a bow tie and a hinged rabbit headpiece.
  const pike = createStudent(4, 1.18, 12);
  interior.add(pike);
  const costume = new T.Group();
  pike.children[0]!.add(costume);
  const face = new Shapes();
  for (const f of [-1, 1]) {
    face.oval(f * 0.15, 1.845, 0.365, 0.132, 0.128, 0.035, ink);
    face.oval(f * 0.15, 1.845, 0.39, 0.102, 0.094, 0.02, 0xc9f4fd);
    face.oval(f * 0.15, 1.845, 0.41, 0.036, 0.058, 0.02, ink);
    face.oval(f * 0.1, 1.72, 0.4, 0.121, 0.046, 0.06, 0x4d2333, f * 0.25);
    face.oval(f * 0.088, 1.416, 0.25, 0.092, 0.074, 0.048, 0xe93c56);
  }
  face.box(0, 1.845, 0.385, 0.11, 0.032, 0.026, ink);
  face.bake(pike.children[0]!);
  face.oval(0, 2.23, 0, 0.48, 0.23, 0.45, cream);
  for (const f of [-1, 1]) {
    face.oval(f * 0.25, 2.7, 0, 0.16, 0.51, 0.13, cream, -f * 0.16);
    face.oval(f * 0.25, 2.7, 0.067, 0.09, 0.39, 0.09, 0xff8294, -f * 0.16);
  }
  face.bake(costume);
  const cone = new T.Mesh(
    new T.CircleGeometry(8, 16, -0.43, 0.86),
    new T.MeshBasicMaterial({
      color: 0xffc32f,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  );
  cone.rotation.x = -Math.PI / 2;
  interior.add(cone);
  const prop = new T.Group();
  interior.add(prop);
  const models: T.Group[] = [];
  for (let i = 0; i < 6; i++) {
    const item = new Shapes(),
      group = new T.Group();
    if (i === 0) {
      item.box(0, 0, 0, 1.3, 0.82, 0.24, ink);
      item.box(0, 0.05, 0.13, 1.1, 0.53, 0.05, cream);
      for (const f of [-1, 1]) item.oval(f * 0.28, 0.04, 0.18, 0.18, 0.18, 0.08, ink);
    } else if (i === 1) {
      item.cylinder(0, 0, 0, 0.69, 0.19, ink, Math.PI / 2);
      for (let j = 0; j < 6; j++)
        item.oval(0.41 * Math.cos(j * 1.047), 0.41 * Math.sin(j * 1.047), 0.12, 0.14, 0.14, 0.05, cream);
    } else if (i === 2) {
      item.oval(0, 0.15, 0, 0.64, 0.72, 0.51, white);
      item.cylinder(0, -0.31, 0, 0.636, 0.7, white);
      for (let k = -2; k <= 2; k++) item.oval(k * 0.23, -0.66, 0.25, 0.18, 0.21, 0.22, white);
      for (const f of [-1, 1]) {
        item.oval(f * 0.21, 0.21, 0.48, 0.075, 0.15, 0.06, ink);
        item.box(f * 0.21, 0.42, 0.47, 0.24, 0.075, 0.09, ink, f * 0.2);
      }
    } else if (i === 3) {
      item.oval(0, -0.21, 0, 0.68, 0.47, 0.51, 0xffdb37);
      item.oval(0, 0.32, 0.15, 0.43, 0.47, 0.44, 0xffdb37);
      item.oval(0, 0.24, 0.57, 0.34, 0.1, 0.27, 0xff6c22);
      for (const f of [-1, 1]) item.oval(f * 0.17, 0.42, 0.56, 0.044, 0.067, 0.04, ink);
    } else if (i === 4) {
      item.box(0, 0, 0, 0.96, 1.22, 0.19, wood);
      item.box(0, 0.04, 0.11, 0.79, 0.98, 0.035, white);
      for (let j = 0; j < 4; j++) item.box(0, 0.31 - j * 0.19, 0.14, 0.58, 0.05, 0.03, ink);
    } else {
      item.cylinder(0, 0.5, 0, 0.116, 0.39, wood);
      item.oval(0, 0.02, 0, 0.45, 0.53, 0.45, gold);
      item.cylinder(0, -0.29, 0, 0.48, 0.26, gold);
      item.cylinder(0, -0.41, 0, 0.6, 0.13, 0xffdb4c);
      item.oval(0, -0.53, 0, 0.14, 0.14, 0.14, ink);
    }
    item.bake(group, false);
    models.push(group);
    prop.add(group);
  }
  const showProp = (index: number) => {
    prop.visible = index >= 0;
    models.forEach((model, i) => (model.visible = i === index));
  };
  const silhouette = new T.Group();
  const shadow = new Shapes();
  shadow.oval(0, 0, 0, 0.52, 0.61, 0.08, ink);
  for (const f of [-1, 1]) {
    shadow.oval(f * 0.27, 0.68, 0, 0.14, 0.53, 0.08, ink, -f * 0.18);
    shadow.oval(f * 0.18, 0.06, 0.07, 0.05, 0.08, 0.025, gold);
  }
  shadow.bake(silhouette, false);
  silhouette.position.set(-17.44, 1.73, -33.37);
  silhouette.visible = false;
  interior.add(silhouette);
  const restored = new T.Group();
  const trophy = models[5]!.clone();
  restored.add(trophy);
  restored.position.set(19, 2.03, -33);
  interior.add(restored);
  restored.visible = false;
  interior.visible = false;
  return { silhouette, interior, cone, pike, costume, prop, showProp, restored };
}
