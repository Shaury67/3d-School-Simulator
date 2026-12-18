import { upstairs, upstairsY } from './bell';
import { createUpper } from './upper';
import * as T from 'three';
import { Shapes } from './geometry';
export { createStudent } from './student';

export type Blocker = { x: number; z: number; width: number; depth: number; bottom?: number; top?: number };
export type Landmark = { name: string; position: T.Vector3; kind: 'building' | 'activity' | 'secret' };
export type BouncePad = { position: T.Vector3; radius: number; mesh: T.Group };
export type HideSpot = { name: string; position: T.Vector3 };
export type PlayBall = { mesh: T.Mesh; home: T.Vector3; velocity: T.Vector3; radius: number };
export type SchoolWorld = ReturnType<typeof createSchoolWorld>;

const cream = 0xffefcf,
  brick = 0xe36240,
  trim = 0x203f5d,
  blue = 0x439ee0,
  white = 0xfff9e9,
  green = 0x148c77;
const point = (x: number, z: number, y = 0.15) => new T.Vector3(x, y, z);

function makeGrassTexture(): T.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#7ed15f';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#73c656';
  for (let i = 0; i < 256; i += 64) ctx.fillRect(i, 0, 32, 256);
  for (let i = 0; i < 140; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    ctx.fillStyle = i % 7 === 0 ? '#a8e878' : i % 11 === 0 ? '#5fb048' : '#8bdd6a';
    ctx.fillRect(x, y, 4, 2);
    ctx.fillRect(x + 2, y - 2, 2, 4);
  }
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(34, 34);
  return tex;
}

function makeChalkboard(scene: T.Scene, roomIndex: number, x: number, y: number, z: number) {
  if (typeof document === 'undefined') return;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 200;
  const ctx = c.getContext('2d');
  if (!ctx) return;
  ctx.fillStyle = '#156f5d';
  ctx.fillRect(0, 0, 512, 200);
  ctx.strokeStyle = '#c98845';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 498, 186);
  ctx.fillStyle = 'rgba(255,255,245,0.88)';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  const lines = [
    ['POP QUIZ: 2 + 2 = PIZZA!', 'NO PAPER PLANES!'],
    ['SHHH! QUIET ZONE', 'RETURN OVERDUE BOOKS'],
    ['CODE CLUB · LEVEL UP!', 'DO NOT HACK THE PC'],
    ['H2O + FIZZ = BOOM!', 'WEAR SAFETY GOGGLES'],
    ['TEACHERS ONLY!', 'STAFF COFFEE BREAK'],
  ][roomIndex] ?? ['SCHOOL SIMULATOR 3D', 'HAVE FUN!'];
  ctx.fillText(lines[0]!, 256, 84);
  ctx.fillStyle = '#ffe56b';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(lines[1]!, 256, 138);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  const board = new T.Mesh(new T.PlaneGeometry(6.3, 2.3), new T.MeshBasicMaterial({ map }));
  board.position.set(x, y, z + 0.09);
  scene.add(board);
}

function sign(
  scene: T.Object3D,
  title: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  background = '#13446d',
) {
  if (typeof document === 'undefined') return;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(10, 10, 492, 40);
  ctx.strokeStyle = '#ffd54f';
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 500, 116);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#11223b';
  ctx.font = '900 56px sans-serif';
  ctx.fillText(title.toUpperCase(), 256, 72, 468);
  ctx.fillStyle = '#fffced';
  ctx.fillText(title.toUpperCase(), 256, 66, 468);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const panel = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map }));
  panel.position.set(x, y, z);
  scene.add(panel);
}

function makeBouncePad(scene: T.Scene, x: number, z: number): BouncePad {
  const group = new T.Group();
  group.position.set(x, 0.16, z);
  const base = new T.Mesh(
    new T.CylinderGeometry(1.15, 1.28, 0.22, 18),
    new T.MeshStandardMaterial({ color: 0x203f5d, roughness: 0.6 }),
  );
  base.position.y = 0.11;
  const cushion = new T.Mesh(
    new T.CylinderGeometry(0.95, 1.0, 0.16, 18),
    new T.MeshStandardMaterial({ color: 0xff4d79, emissive: 0x450b1d, roughness: 0.45 }),
  );
  cushion.name = 'pad-top';
  cushion.position.y = 0.26;
  const ring = new T.Mesh(new T.TorusGeometry(0.62, 0.075, 8, 20), new T.MeshBasicMaterial({ color: 0xffe44d }));
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.35;
  group.add(base, cushion, ring);
  scene.add(group);
  return { position: new T.Vector3(x, 0.15, z), radius: 1.25, mesh: group };
}

export function createSchoolWorld() {
  const scene = new T.Scene();
  scene.background = new T.Color(0x69c9ff);
  scene.fog = new T.Fog(0xc6ebff, 50, 148);

  const ambient = new T.HemisphereLight(0xfffdf7, 0x9ac1f0, 1.65);
  const sun = new T.DirectionalLight(0xffefc7, 2.2);
  sun.position.set(32, 52, 28);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -56, right: 56, top: 56, bottom: -56, far: 190 });
  sun.shadow.normalBias = 0.04;
  sun.shadow.bias = -0.0002;
  scene.add(ambient, sun);

  // Camera-centred sky. Reuse the day/night colours without extra light sources.
  const skyDome = new T.Mesh(
    new T.SphereGeometry(235, 32, 16),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        horizon: { value: scene.fog.color },
        zenith: { value: new T.Color(0x69c9ff) },
      },
      vertexShader: `
      varying float elevation;
      void main() {
        elevation = normalize(position).y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
      fragmentShader: `
      uniform vec3 horizon, zenith;
      varying float elevation;
      void main() {
        vec3 top = zenith * vec3(.32, .68, 1.);
        gl_FragColor = vec4(mix(horizon, top, smoothstep(.01, .60, elevation)), 1.);
        #include <colorspace_fragment>
      }`,
    }),
  );
  skyDome.renderOrder = 10;
  scene.add(skyDome);

  const sunOrb = new T.Mesh(
    new T.SphereGeometry(5.5, 16, 12),
    new T.MeshBasicMaterial({ color: 0xfff3a8, fog: false }),
  );
  sunOrb.position.set(64, 78, -68);
  scene.add(sunOrb);

  const landmarks: Landmark[] = [];
  const blockers: Blocker[] = [];
  const mark = (name: string, x: number, z: number, kind: Landmark['kind'] = 'activity', y = 0.15) =>
    landmarks.push({ name, position: point(x, z, y), kind });
  const solid = (x: number, z: number, width: number, depth: number, top = 5, bottom = 0) =>
    blockers.push({ x, z, width, depth, top, bottom });

  const s = new Shapes(true);
  const { box, oval, cylinder } = s;
  const wall = (x: number, z: number, w: number, d: number, h: number, c: number, y = 0) => {
    box(x, y + h / 2, z, w, h, d, c);
    solid(x, z, w, d, h + y, y);
  };

  const grassTex = makeGrassTexture();
  const groundMesh = new T.Mesh(
    new T.PlaneGeometry(310, 310),
    grassTex
      ? new T.MeshStandardMaterial({ map: grassTex, roughness: 0.92, metalness: 0.0 })
      : new T.MeshStandardMaterial({ color: 0x7ed15f, roughness: 0.92 }),
  );
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.position.y = 0;
  groundMesh.receiveShadow = true;
  scene.add(groundMesh);

  const sky = new Shapes();
  for (let i = 0; i < 38; i++) {
    const a = i * 2.4;
    const x = Math.cos(a) * 87,
      z = 2 + Math.sin(a) * 130;
    sky.oval(x, 0, z, 15, 10 + (i % 8), 19, i % 3 === 0 ? 0x4ca183 : 0x56ae8c);
    sky.box(x * 0.93, 4.5, z * 0.93, 7, 13 + (i % 12), 8, i % 2 ? 0x99cbe8 : 0xb3e2ec);
  }
  sky.bake(scene, false);

  // All 54 puffs rotate as one bank, so submit them in a single draw call.
  const clouds = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 1),
    new T.MeshLambertMaterial({ color: 0xfffcf4 }),
    54,
  );
  const puff = new T.Object3D();
  for (let i = 0; i < 18; i++) {
    const angle = (i / 18) * Math.PI * 2;
    const dist = 42 + (i % 4) * 20;
    for (let j = -1; j <= 1; j++) {
      puff.position.set(
        Math.cos(angle) * dist + j * 3.2,
        22 + (i % 5) * 3.5 + (j === 0 ? 0.9 : 0),
        12 + Math.sin(angle) * dist + j * 0.6,
      );
      puff.scale.set(j === 0 ? 4.4 : 3.1, j === 0 ? 2.5 : 1.7, 2.8);
      puff.updateMatrix();
      clouds.setMatrixAt(i * 3 + j + 1, puff.matrix);
    }
  }
  scene.add(clouds);

  const path = 0xf5d6a4;
  box(0, 0.045, 14, 10, 0.15, 92, path);
  box(0, 0.04, 0, 115, 0.14, 7.6, path);
  box(0, 0.05, 27, 78, 0.18, 4, 0x64788f);
  for (let i = -11; i <= 11; i++) box(i * 3.3, 0.156, 27, 1.85, 0.02, 0.16, cream);
  for (let i = -5; i < 20; i++) box(0, 0.132, i * 3, 9.9, 0.012, 0.08, 0xd8ba92);
  for (const side of [-1, 1]) {
    box(5 * side, 0.106, 14, 0.3, 0.12, 92, cream);
    box(15 * side, 0.04, -11, 21, 0.126, 6, path);
    box(side * 34, 0.04, 7, 15, 0.09, 44, path);
    for (let i = 0; i < 33; i++) {
      const z = i * 5.9 - 92;
      box(side * 59, 0.85, z, 0.32, 1.7, 5.9, brick);
      box(side * 59, 1.05, z, 0.66, 2.1, 0.66, cream);
    }
    if (side === 1) for (const z of [-94, 98]) box(0, 0.8, z, 118, 1.6, 0.35, brick);
  }

  box(0, 0.06, -28, 50, 0.18, 25, 0xf8dfb1);
  for (const side of [-1, 1]) wall(side * 13.75, -40.5, 22.5, 0.5, 5, cream);
  for (const side of [-1, 1]) {
    wall(side * 25, -28, 0.46, 25, 5.5, brick);
    wall(side * 12, -15.5, 14, 0.55, 5, brick);
    if (side < 0) wall(-22, -15.5, 6, 0.55, 5, brick);
    else wall(23.75, -15.5, 2.5, 0.55, 5, brick);
  }

  const windowGlassMat = new T.MeshStandardMaterial({
    color: 0x62b8ec,
    emissive: 0xffc65c,
    emissiveIntensity: 0.05,
    roughness: 0.25,
    metalness: 0.15,
  });
  // Paint the reflections once. The original emissive layer still lights up at dusk.
  if (typeof document !== 'undefined') {
    const glass = document.createElement('canvas');
    glass.width = glass.height = 128;
    const ctx = glass.getContext('2d')!;
    const tint = ctx.createLinearGradient(0, 0, 0, 128);
    tint.addColorStop(0, '#2564af');
    tint.addColorStop(0.65, '#78cdf7');
    tint.addColorStop(1, '#bcecff');
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, 128, 128);
    ctx.transform(1, 0, -0.55, 1, 0, 0);
    ctx.fillStyle = 'rgba(255,255,255,.43)';
    ctx.fillRect(65, 0, 15, 128);
    ctx.fillRect(86, 0, 5, 128);
    ctx.fillRect(151, 0, 11, 128);
    windowGlassMat.color.setHex(0xffffff);
    windowGlassMat.map = new T.CanvasTexture(glass);
    windowGlassMat.map.colorSpace = T.SRGBColorSpace;
  }
  const windowPaneGeo = new T.PlaneGeometry(1.98, 2.1);
  const windowAt = (x: number, y: number, z: number) => {
    box(x, y, z, 2.54, 2.69, 0.22, cream);
    box(x, y, z + 0.13, 2.23, 2.37, 0.08, trim);
    const pane = new T.Mesh(windowPaneGeo, windowGlassMat);
    pane.position.set(x, y, z + 0.19);
    scene.add(pane);
    box(x, y, z + 0.24, 0.095, 2.2, 0.055, white);
    box(x, y + 0.05, z + 0.24, 2.07, 0.09, 0.055, white);
    box(x, y - 1.32, z + 0.18, 2.8, 0.18, 0.48, cream);
  };

  for (const side of [-1, 1]) {
    const x = side * 15;
    box(x, 7.5, -15.5, 20.3, 3.9, 0.55, brick);
    box(x, 5.37, -15.35, 20.5, 0.43, 1.1, white);
    box(x, 9.4, -15.38, 20.8, 0.36, 1.2, cream);
    box(x, 9.77, -15.42, 21, 0.42, 1.4, trim);
    for (let i = 0; i < 5; i++) {
      const wx = side * (7.5 + i * 3.81);
      windowAt(wx, 7.27, -15.19);
      if (side < 0 || i < 3) windowAt(wx, 2.72, -15.19);
      box(wx - 1.87 * side, 7.1, -15.13, 0.36, 4.24, 0.49, 0xe98958);
    }
    for (const px of [4.65, 8.95]) {
      wall(px * side, -13.93, 0.75, 0.86, 5, cream);
      box(px * side, 0.57, -13.93, 1.04, 1.12, 1.08, trim);
      box(px * side, 4.63, -13.93, 1.04, 0.42, 1.08, white);
    }
    for (let i = 0; i < 4; i++) {
      const lx = side * (5.9 + i * 0.7);
      box(lx, 1.68, -15.11, 0.66, 3, 0.3, i % 2 ? 0x2679cd : 0x3893eb);
      box(lx + 0.2, 1.6, -14.93, 0.068, 0.29, 0.06, cream);
      for (let n = 0; n < 3; n++) box(lx, 2.8 - n * 0.12, -14.94, 0.39, 0.046, 0.05, trim);
    }
    box(side * 5.35, 7.35, -14.4, 1.26, 4.45, 0.15, 0x164c90);
    for (let j = 0; j < 2; j++) box(side * 5.35, 5.47 + j * 0.28, -14.31, 1.25, 0.13, 0.05, 0xffbd35);
    box(side * 5.35, 7.7, -14.3, 0.65, 0.65, 0.05, 0xffbd35, Math.PI / 4);
  }
  box(0, 5.06, -14.98, 19.8, 0.49, 3.9, trim);
  box(0, 5.4, -14.96, 19.94, 0.22, 4, cream);
  box(0, 7.07, -15.44, 10, 3.27, 0.8, brick);
  for (const x of [-3.1, 0, 3.1]) windowAt(x, 7.25, -15);
  box(0, 9.06, -15.4, 10.7, 0.55, 1.43, cream);
  box(0, 9.45, -15.4, 11, 0.37, 1.66, trim);
  sign(scene, 'School Simulator 3D', 0, 4.67, -12.94, 9.2, 1.24);
  solid(0, -15, 20, 4, 5.55, 4.12);

  box(0, 11.65, -17, 5.4, 4.5, 5.4, brick);
  for (const x of [-2.49, 2.49]) box(x, 11.64, -14.21, 0.42, 4.55, 0.48, cream);
  box(0, 13.99, -17, 6.12, 0.45, 6.12, cream);
  const roof = new T.ConeGeometry(4.75, 3.25, 4);
  s.piece(roof, trim, 0, 15.76, -17, 1, 1, 1, 0, 0, Math.PI / 4);
  roof.dispose();
  cylinder(0, 17.75, -17, 0.07, 2.2, trim);
  const flags: T.Mesh[] = [];
  const topFlag = new T.Mesh(
    new T.BoxGeometry(1.85, 0.96, 0.08),
    new T.MeshStandardMaterial({ color: 0xffb624, roughness: 0.6 }),
  );
  topFlag.position.set(0.95, 18.39, -17);
  scene.add(topFlag);
  flags.push(topFlag);

  cylinder(0, 11.65, -14.24, 1.9, 0.26, trim, Math.PI / 2);
  cylinder(0, 11.65, -14.06, 1.66, 0.17, white, Math.PI / 2);
  for (let n = 0; n < 12; n++) {
    const a = (n * Math.PI) / 6;
    box(Math.sin(a) * 1.41, 11.65 + Math.cos(a) * 1.41, -13.96, 0.09, 0.24, 0.045, trim, -a);
  }
  const handMat = new T.MeshStandardMaterial({ color: trim, roughness: 0.5 });
  const clockHourHand = new T.Group();
  clockHourHand.position.set(0, 11.65, -13.88);
  const hourBar = new T.Mesh(new T.BoxGeometry(0.16, 0.88, 0.07), handMat);
  hourBar.position.y = 0.36;
  clockHourHand.add(hourBar);
  const clockMinuteHand = new T.Group();
  clockMinuteHand.position.set(0, 11.65, -13.84);
  const minBar = new T.Mesh(new T.BoxGeometry(0.11, 1.24, 0.07), handMat);
  minBar.position.y = 0.52;
  clockMinuteHand.add(minBar);
  scene.add(clockHourHand, clockMinuteHand);
  cylinder(0, 11.65, -13.78, 0.16, 0.12, brick, Math.PI / 2);

  const rooms = ['Classroom', 'Library', 'Computer Lab', 'Science Lab', 'Staff Room'];
  for (const [i, name] of rooms.entries()) {
    const x = (i - 2) * 9.5;
    const color = [0xde7254, 0x178775, 0x2580be, 0x815bb6, 0xcf8739][i]!;
    if (i !== 2) wall(x, -34, 9.5, 0.36, 4.25, cream);
    else for (const side of [-1, 1]) wall(side * 3.5, -34, 2.5, 0.36, 4.25, cream);
    wall(x - 4.75, -28.4, 0.31, 11.2, 4.25, cream);
    box(x, 4.28, -28.4, 9.5, 0.072, 11.6, color);
    solid(x, -28.4, 9.5, 11.6, 4.34, 4.24);
    if (i === 2) sign(scene, 'NORTH WING', 0, 3.65, -33.74, 5.8, 1.1, '#6637a5');
    else {
      box(x, 2.26, -33.76, 6.5, 2.44, 0.15, green);
      makeChalkboard(scene, i, x, 2.26, -33.76);
    }
    sign(scene, name, x, 3.77, -22.44, 5.6, 1.15);
    mark(name, x, -28.7, 'building');
    for (const side of [-1, 1]) {
      const dx = x + side * 2.48;
      if (i === 1) {
        wall(dx, -28.6, 0.48, 6, 3.1, 0x924637);
        for (let j = 0; j < 4; j++)
          for (let k = 0; k < 12; k++)
            box(
              dx - side * 0.25,
              0.62 + j * 0.67,
              -31.18 + k * 0.46,
              0.37,
              0.55,
              0.36,
              [brick, green, blue, 0xffb42e][(j + k) % 4]!,
            );
      } else
        for (let j = 0; j < 3; j++) {
          const z = -25.1 - j * 2.62;
          box(dx, 1.06, z, 2.44, 0.16, 1.1, 0xd08547);
          solid(dx, z, 2.45, 1.14, 1.15);
          for (const f of [-1, 1]) box(dx + f * 0.95, 0.58, z, 0.12, 0.93, 0.8, trim);
          box(dx, 0.6, z + 0.81, 0.9, 0.95, 0.21, color);
          if (i === 2) {
            box(dx, 1.59, z, 1.24, 0.86, 0.19, trim);
            box(dx, 1.6, z + 0.105, 1.05, 0.64, 0.025, 0x45d8ff);
          }
          if (i === 3) {
            cylinder(dx, 1.39, z, 0.19, 0.49, j % 2 ? 0x39e58c : 0xff5a8a);
            cylinder(dx, 1.72, z, 0.11, 0.24, white);
          }
        }
    }
  }
  wall(23.75, -28.4, 0.31, 11.2, 4.25, cream);

  for (let n = 0; n < 16; n++) {
    const h = ((n + 1) * 4.2) / 16;
    box(20.65, h / 2, -8.5 - (n + 0.5) * 0.625, 3.52, h, 0.626, 0xd48d56);
    box(20.65, h, -8.5 - n * 0.625, 3.52, 0.07, 0.08, cream);
  }
  for (const side of [-1, 1]) {
    const x = 20.65 + side * 1.82;
    solid(x, -13.5, 0.13, 10, 5.25);
    for (let i = 0; i < 10; i++) box(x, 0.65 + i * 0.21, -9 - i, 0.17, 1.3 + i * 0.42, 1, brick);
    box(x, 3.23, -13.5, 0.24, 0.16, 10.82, cream, 0, 0.397);
  }
  wall(20.65, -18.38, 3.6, 0.23, 3.65, brick);
  const upper = createUpper(scene, blockers, landmarks, sign);
  // Second-storey masonry, copper coping, window surrounds and festival pennants.
  box(0, 9.38, -26.4, 50.95, 0.49, 17.58, trim);
  box(0, 9.72, -26.4, 50.6, 0.19, 17.4, 0x45748c);
  box(0, 7.1, -34.41, 50.36, 4.18, 0.48, brick);
  for (const side of [-1, 1]) {
    box(24.96 * side, 7.05, -26.28, 0.54, 4.25, 16.7, brick);
    box(25.12 * side, 5.11, -26.28, 0.53, 0.32, 16.7, cream);
    for (let j = 0; j < 4; j++) {
      const z = -20.18 - 3.88 * j;
      box(25.26 * side, 7.2, z, 0.18, 2.93, 2.85, cream);
      box(25.39 * side, 7.21, z, 0.15, 2.58, 2.52, 0x3875aa);
      box(25.48 * side, 7.21, z, 0.12, 2.58, 0.12, white);
      box(25.48 * side, 7.4, z, 0.12, 0.12, 2.52, white);
    }
    box(10.4 * side, 2, -14.8, 0.32, 4.34, 0.61, cream);
    for (let j = 0; j < 4; j++) {
      const x = (7.5 + j * 3.81) * side;
      if (side === 1 && j >= 3) continue;
      box(x, 5.9, -14.66, 2.62, 0.36, 0.53, 0x743947);
      for (let k = -2; k <= 2; k++) {
        oval(x + k * 0.46, 6.17, -14.65, 0.38, 0.24, 0.32, 0x248665);
        oval(x + k * 0.46, 6.34, -14.44, 0.15, 0.15, 0.14, k % 2 ? 0xffc644 : 0xff6287);
      }
    }
  }
  sign(scene, '2F  •  BELL CLUB', 20.65, 6.09, -14.91, 4.85, 1.08, '#873451');
  for (let i = -8; i <= 8; i++) {
    const h = 8.16 + i * i * 0.014;
    box(i * 1.12, h, -13.12, 1.16, 0.044, 0.048, trim, i * 0.025);
    const c = [0xffc740, 0x2bc8bf, 0xff496e][(i + 9) % 3]!;
    box(i * 1.12, h - 0.43, -13.12, 0.62, 0.62, 0.09, c, 0.785);
  }
  mark('Upper Corridor', 20.6, -21, 'building', 4.34);
  mark('Staircase', 20.6, -18.6, 'activity', 4.34);
  mark('Main Entrance', 0, -8);
  mark('East Corridor', 7.55, -13.72);
  mark('Secret Passage', -22, -10, 'secret');

  for (const side of [-1, 1])
    for (const [i, z] of [-22, 0, 17].entries()) {
      const x = 34 * side;
      const name = (
        side < 0
          ? ['Cafeteria', 'Gymnasium', 'Science Annex']
          : ['Principal Office', 'Assembly Ground', 'Secret Room']
      )[i]!;
      const c = [0xf78d4e, 0x4f8bcc, 0x219c8b][i]!;
      const depth = i === 0 ? 13 : 9;
      box(x, 0.05, z, 14, 0.2, depth, 0xf0c68d);
      wall(x, z - depth / 2, 14, 0.38, 5, cream);
      for (const f of [-1, 1]) {
        wall(x + f * 7, z, 0.36, depth, 5, c);
        wall(x + f * 5, z + depth / 2, 4, 0.4, 5, c);
        windowAt(x + f * 5, 2.72, z + depth / 2 + 0.19);
        if (!i) {
          box(x + f * 3, 1, z, 2.8, 0.2, 1.42, 0xb5643a);
          box(x + f * 3, 0.52, z, 2, 0.94, 0.83, trim);
          solid(x + f * 3, z, 2.8, 1.42, 1.12);
        }
      }
      box(x, 5.18, z, 14.96, 0.42, depth + 1, trim);
      solid(x, z, 15, depth + 1, 5.4, 4.95);
      sign(scene, name, x, 4.42, z + depth / 2 + 0.54, 6.4, 1.45);
      if (i !== 1 || side === 1) mark(name, x, z + 2, name === 'Secret Room' ? 'secret' : 'building');
    }

  // A walk-through computer lab leads to a second academic wing and festival court.
  box(0, 0.05, -47, 9, 0.17, 15, path);
  box(0, 0.06, -62, 61, 0.18, 24, 0xffe4bb);
  box(0, 0.14, -54, 60, 0.05, 6, 0x80c9d6);
  for (const side of [-1, 1]) {
    box(3.8 * side, 0.14, -46, 0.34, 0.04, 15, 0xe88641);
    box(34 * side, 0.04, -43, 6, 0.12, 31, path);
    box(19 * side, 0.04, -54, 36, 0.11, 6, path);
    wall(30 * side, -65.5, 0.5, 17, 4.85, brick);
    wall(16 * side, -50, 28, 0.42, 4.85, brick);
    for (let j = 0; j < 6; j++) windowAt(side * (4.5 + 4.35 * j), 2.5, -49.76);
    for (let j = 0; j < 3; j++) {
      const x = side * (6 + j * 10);
      box(x, 0.58, -47, 6, 1, 2, cream);
      solid(x, -47, 6, 2, 1.1);
      for (let k = -2; k <= 2; k++) oval(x + k, 1.25, -47, 0.86, 0.73, 0.85, k % 2 === 0 ? 0xfb829d : 0x4aba7c);
    }
  }
  box(0, 4.96, -53.5, 61, 0.35, 8, trim);
  solid(0, -53.5, 61, 8, 5.14, 4.78);
  sign(scene, 'NORTH WING', 0, 4.52, -49.25, 8.2, 1.55, '#6d3ab2');

  const clubs = ['Art Studio', 'Music Room', 'Class 8B', 'Robotics Lab', 'Planetarium'];
  const themes = [0xff705c, 0x9562df, 0x1fa884, 0x2794df, 0x4543a3];
  const boards = ['ART CLUB', 'DO   RE   MI', '8B  •  QUIZ CLUB', 'BOT WORKSHOP', 'SOLAR SYSTEM'];
  for (const [i, club] of clubs.entries()) {
    const x = (i - 2) * 12,
      c = themes[i]!;
    if (i > 0) wall(x - 6, -65.5, 0.34, 17, 4.85, cream);
    wall(x, -74, 12, 0.45, 4.85, c);
    box(x, 5.05, -65.5, 12, 0.48, 17.6, c);
    solid(x, -65.5, 12, 17.6, 5.3, 4.81);
    sign(scene, club, x, 3.87, -56.66, 6.4, 1.2, '#254275');
    sign(scene, boards[i]!, x, 2.68, -73.69, 7.5, 2.24, i === 4 ? '#181852' : '#175461');
    box(x, 0.154, -65.3, 3.5, 0.04, 15, c);
    mark(club, x, -65, 'building');
    // Architectural details are batched with the room instead of separate draw calls.
    box(x, 4.77, -65.5, 11.7, 0.07, 16.55, 0xfff4de);
    for (let row = 0; row < 8; row++) box(x, 0.158, -58 - row * 2, 11.8, 0.017, 0.035, 0xd8b587);
    box(x, 1.46, -73.34, 7.8, 0.12, 0.45, 0xffc961);
    for (let k = 0; k < 5; k++) box(x - 3 + k * 0.36, 1.56, -73.32, 0.22, 0.08, 0.08, themes[k]!);
    for (const side of [-1, 1]) {
      const wx = x + 5.77 * side;
      box(wx, 0.85, -65.5, 0.11, 1.39, 16.6, c);
      box(wx, 1.55, -65.5, 0.17, 0.12, 16.6, white);
      box(wx, 4.48, -65.5, 0.22, 0.4, 16.6, trim);
      box(x + side * 1.65, 0.186, -65.3, 0.058, 0.013, 15, 0xffd471);
      box(x + side * 4.6, 1.12, -73.21, 1.3, 1.95, 0.91, trim);
      for (let k = 0; k < 3; k++) {
        box(x + side * 4.6, 0.55 + 0.56 * k, -72.72, 1.17, 0.49, 0.08, 0xfbb05e);
        box(x + side * 4.6, 0.55 + 0.56 * k, -72.64, 0.4, 0.07, 0.08, trim);
      }
      cylinder(x + side * 4.6, 2.31, -73.2, 0.32, 0.52, 0xe98345);
      for (let k = -1; k <= 1; k++)
        oval(
          x + side * 4.6 + k * 0.23,
          2.76 + (k === 0 ? 0.32 : 0),
          -73.2,
          0.23,
          0.52,
          0.25,
          k === 0 ? 0x95e14a : 0x36b478,
        );
      for (let k = 0; k < 3; k++) {
        const z = -61 - k * 4;
        box(x + side * 2.34, 4.64, z, 0.97, 0.22, 2.36, trim);
        box(x + side * 2.34, 4.51, z, 0.78, 0.1, 2.16, 0xfffede);
        box(wx - side * 0.11, 3.05, z, 0.12, 2.44, 3.08, trim);
        box(wx - side * 0.19, 3.05, z, 0.05, 2.17, 2.84, 0x85deff);
        box(wx - side * 0.24, 3.05, z, 0.1, 2.27, 0.1, white);
        box(wx - side * 0.24, 3.18, z, 0.1, 0.1, 2.91, white);
        box(wx - side * 0.3, 1.92, z, 0.46, 0.13, 3.13, white);
      }
    }

    for (const side of [-1, 1]) {
      wall(x + side * 4.05, -57, 3.9, 0.3, 4.85, c);
      for (let j = 0; j < 3; j++) {
        const dx = x + side * 3.82,
          z = -61 - 4 * j;
        const hue = themes[(i + j + (side > 0 ? 1 : 3)) % 5]!;
        box(dx, 1, z, 2.85, 0.2, 1.55, 0x965837);
        solid(dx, z, 2.85, 1.55, 1.12);
        for (const f of [-1, 1]) box(dx + f * 1.14, 0.54, z, 0.22, 1, 1.24, trim);
        if (i === 0) {
          box(dx, 2.06, z, 2.13, 1.9, 0.18, cream);
          for (let k = -1; k <= 1; k++)
            oval(dx + 0.53 * k, 2.1 + 0.3 * k, z + 0.11, 0.42, 0.43, 0.1, themes[j + k + 1]!);
        } else if (i === 1) {
          box(dx, 1.3, z, 2.72, 0.4, 1.25, trim);
          for (let k = 0; k < 8; k++) {
            box(dx + (k - 3.5) * 0.32, 1.49, z, 0.3, 0.15, 1, cream);
            if (![2, 6, 7].includes(k)) box(dx + (k - 3) * 0.32, 1.62, z - 0.2, 0.13, 0.15, 0.58, 0x202641);
          }
        } else if (i === 2) {
          box(dx, 1.16, z, 1, 0.1, 0.76, hue);
          box(dx, 1.27, z, 0.91, 0.12, 0.7, white);
          box(dx, 1.35, z, 0.95, 0.045, 0.71, hue);
          cylinder(dx + side * 0.87, 1.33, z, 0.16, 0.52, 0xf5992e);
          for (let n = -1; n <= 1; n++)
            cylinder(dx + side * 0.87 + n * 0.084, 1.7, z, 0.033, 0.44 + 0.07 * n, themes[n + 2]!);
          box(dx, 0.66, z + 1.2, 1.32, 0.22, 0.9, c);
          box(dx, 1.12, z + 1.57, 1.32, 1, 0.16, c);
          for (const f of [-1, 1]) box(dx + f * 0.51, 0.41, z + 1.2, 0.1, 0.58, 0.76, trim);
          solid(dx, z + 1.2, 1.32, 0.9, 1.65);
        } else if (i === 3) {
          box(dx, 1.5, z, 1.12, 0.79, 0.9, hue);
          box(dx, 2.2, z, 1.5, 0.86, 0.96, trim);
          for (const f of [-1, 1]) oval(dx + f * 0.33, 2.2, z + 0.49, 0.145, 0.19, 0.06, 0x69fff6);
          cylinder(dx, 2.82, z, 0.05, 0.4, trim);
          oval(dx, 3.03, z, 0.14, 0.14, 0.14, hue);
        } else {
          cylinder(dx, 1.51, z, 0.08, 0.92, trim);
          oval(dx, 2.12, z, 0.72, 0.72, 0.72, hue);
          oval(dx, 2.15, z, 1.1, 0.06, 1.1, 0xffdd7b);
          for (let k = 0; k < 5; k++)
            oval(dx + (k - 2) * 0.63, 4.54, z + Math.cos(k * 3), 0.085, 0.085, 0.085, cream);
        }
      }
    }
  }
  box(0, 0.036, -81, 63, 0.13, 11, path);
  cylinder(0, 0.32, -82, 3.28, 0.61, cream);
  cylinder(0, 0.64, -82, 2.92, 0.12, 0x56cefb);
  solid(0, -82, 6.4, 6.4, 1.2);
  for (let i = -3; i <= 3; i++)
    cylinder(i * 0.62, 1.07, -82, 0.24, 3.45 - Math.abs(i) * 0.51, themes[Math.abs(i)]!);
  mark('Festival Court', 0, -76.8);
  for (const side of [-1, 1])
    for (let j = 0; j < 4; j++) {
      const x = (8 + 6 * j) * side;
      cylinder(x, 1.48, -81, 0.12, 3, trim);
      cylinder(x, 3, -81, 2.12, 0.26, themes[j]!);
      cylinder(x, 0.98, -81, 1.43, 0.19, cream);
      solid(x, -81, 2.86, 2.86, 1.1);
    }
  box(-34, 0.15, 8, 15, 0.12, 7.5, 0x357eb6);
  box(-34, 0.23, 8, 0.1, 0.02, 7.3, white);
  const rimGeo = new T.TorusGeometry(0.52, 0.065, 6, 20);
  for (const side of [-1, 1]) {
    box(-34, 0.232, 8 + 3.54 * side, 14.7, 0.02, 0.1, white);
    const x = -34 + 6.9 * side;
    box(x - side * 1.5, 0.226, 8, 3.1, 0.02, 3.1, 0xee7852);
    cylinder(x, 1.97, 8, 0.09, 3.6, trim);
    box(x, 3.6, 8, 0.16, 1.5, 2.6, white);
    box(x - 0.1 * side, 3.6, 8, 0.06, 0.88, 1.23, brick);
    s.piece(rimGeo, 0xff5318, x - side * 0.64, 3.22, 8, 1, 1, 1, 0, Math.PI / 2);
  }
  rimGeo.dispose();
  mark('Basketball Court', -34, 8);

  box(0, 0.06, 72, 39, 0.15, 27, 0x48ad62);
  for (let i = -4; i <= 4; i++) box(4 * i, 0.15, 72, 4, 0.02, 25, i % 2 ? 0x72bf54 : 0x5bb565);
  box(0, 0.175, 72, 0.14, 0.03, 24, white);
  const centerCircleGeo = new T.TorusGeometry(4, 0.08, 4, 36);
  s.piece(centerCircleGeo, white, 0, 0.18, 72, 1, 1, 1, 0, Math.PI / 2);
  centerCircleGeo.dispose();
  for (const f of [-1, 1]) {
    box(17 * f, 0.175, 72, 0.17, 0.03, 24, white);
    box(0, 0.175, 72 + 12 * f, 34, 0.03, 0.17, white);
    for (const z of [68, 76]) cylinder(17 * f, 1.6, z, 0.11, 3, white);
    box(17 * f, 3.1, 72, 0.21, 0.21, 8, white);
  }
  mark('Football Ground', 0, 72);
  mark('Parking Area', 0, 27);
  const coneGeo = new T.ConeGeometry(0.36, 0.96, 9);
  for (let i = 0; i < 6; i++) s.piece(coneGeo, 0xfc7428, -12 + i * 4.8, 0.61, 27 + (i % 2 ? 1 : -1), 1, 1, 1);
  coneGeo.dispose();

  cylinder(0, 0.47, 43, 3.5, 0.78, cream);
  cylinder(0, 0.9, 43, 3.2, 0.15, 0x22bdee);
  cylinder(0, 1.68, 43, 0.46, 1.51, cream);
  cylinder(0, 2.4, 43, 1.65, 0.3, cream);
  solid(0, 43, 6.45, 6.45, 1);
  mark('Garden', 0, 37);

  const waterRings = new T.Group();
  waterRings.position.set(0, 0.99, 43);
  const ringMat = new T.MeshBasicMaterial({ color: 0xb6f2ff, transparent: true, opacity: 0.72 });
  for (let i = 0; i < 3; i++) {
    const r = new T.Mesh(new T.TorusGeometry(0.8 + i * 0.7, 0.045, 6, 24), ringMat);
    r.rotation.x = Math.PI / 2;
    waterRings.add(r);
  }
  const spout = new T.Mesh(
    new T.IcosahedronGeometry(0.55, 1),
    new T.MeshStandardMaterial({ color: 0x56d8ff, emissive: 0x117ca8, emissiveIntensity: 0.25, roughness: 0.2 }),
  );
  spout.position.y = 1.95;
  waterRings.add(spout);
  scene.add(waterRings);

  const lamps: T.Mesh[] = [];
  const lampBulbMat = new T.MeshStandardMaterial({
    color: 0xfff4cd,
    emissive: 0xffd263,
    emissiveIntensity: 0.2,
    roughness: 0.3,
  });
  const lampBulbGeo = new T.SphereGeometry(0.36, 12, 10);

  const tree = (x: number, z: number, k: number, pink = false) => {
    cylinder(x, 1.9 * k, z, 0.27 * k, 3.8 * k, 0x80402d);
    solid(x, z, 0.56 * k, 0.56 * k, 4 * k);
    for (let j = -1; j <= 1; j++) {
      const shade = pink ? [0xf07591, 0xffabc1, 0xff90ac] : [0x269862, 0x8bc93e, 0x55b737];
      oval(x + j * 1.36 * k, (j ? 3.82 : 5.35) * k, z + 0.44 * j, 1.99 * k, 2.27 * k, 1.92 * k, shade[j + 1]!);
    }
  };

  for (const side of [-1, 1]) {
    for (let i = 0; i < 14; i++)
      tree(side * (50 + Math.sin(i) * 3), i * 10.5 - 49, 1.2 + (i % 4) * 0.15, i % 4 === 1);
    for (const z of [-6, 6, 17, 34, 50]) {
      tree(10.3 * side, z, 1.12, z === 6 || z === 34);
      const x = side * 7.3;
      box(x, 0.34, z, 3.2, 0.62, 3, cream);
      solid(x, z, 3.2, 3, 0.82);
      box(x, 0.74, z, 3, 0.44, 2.8, 0x299558);
      for (let j = 0; j < 10; j++)
        oval(
          x + Math.sin(j * 17) * 1.29,
          1.02,
          z + Math.cos(j * 11) * 1.14,
          0.19,
          0.19,
          0.19,
          [0xff6a6a, 0xffbe27, white][j % 3]!,
        );
    }
    for (const z of [-5, 8, 19, 36, 48]) {
      const x = side * 5.38;
      cylinder(x, 2.09, z, 0.088, 4.2, trim);
      cylinder(x, 0.47, z, 0.21, 0.8, trim);
      const bulb = new T.Mesh(lampBulbGeo, lampBulbMat);
      bulb.position.set(x, 4.4, z);
      scene.add(bulb);
      lamps.push(bulb);
      cylinder(x, 4.78, z, 0.33, 0.12, trim);
      box(x + side * 0.69, 3.56, z, 1.4, 0.065, 0.075, trim);
      const banner = new T.Mesh(
        new T.BoxGeometry(1.07, 1.86, 0.08),
        new T.MeshStandardMaterial({ color: z === 8 ? brick : 0x1866bf, roughness: 0.75 }),
      );
      banner.position.set(x + side * 0.75, 2.61, z);
      scene.add(banner);
      flags.push(banner);
    }
    for (const z of [6, 18, 36]) {
      const x = 16 * side;
      for (const dx of [-1, 1]) box(x + dx, 0.42, z, 0.16, 0.84, 0.5, trim);
      for (const h of [0.8, 1.18, 1.45])
        box(x, h, z - (h > 0.9 ? 0.32 : 0), 3, 0.21, h > 0.9 ? 0.17 : 0.8, 0xb86737);
      solid(x, z, 3, 0.84, 1.53);
    }
    for (let i = -4; i <= 4; i++) tree(i * 11, side < 0 ? -88 : 93, 1.35, i % 3 === 0);
  }
  s.bake(scene);

  const petals = new T.InstancedMesh(
    new T.PlaneGeometry(0.18, 0.12),
    new T.MeshBasicMaterial({ color: 0xffc6d9, side: T.DoubleSide }),
    36,
  );
  petals.frustumCulled = false;
  scene.add(petals);

  const bouncePads: BouncePad[] = [
    makeBouncePad(scene, -22, 13),
    makeBouncePad(scene, 14, 11),
    makeBouncePad(scene, -11, 56),
  ];

  const playBalls: PlayBall[] = [];
  const soccerMesh = new T.Mesh(
    new T.IcosahedronGeometry(0.34, 1),
    new T.MeshStandardMaterial({ color: 0xfffdf5, roughness: 0.45 }),
  );
  soccerMesh.position.set(-4, 0.49, 68);
  soccerMesh.castShadow = true;
  scene.add(soccerMesh);
  playBalls.push({
    mesh: soccerMesh,
    home: new T.Vector3(-4, 0.49, 68),
    velocity: new T.Vector3(),
    radius: 0.34,
  });

  const hoopsMesh = new T.Mesh(
    new T.IcosahedronGeometry(0.3, 1),
    new T.MeshStandardMaterial({ color: 0xff701a, roughness: 0.5 }),
  );
  hoopsMesh.position.set(-32, 0.51, 9.5);
  hoopsMesh.castShadow = true;
  scene.add(hoopsMesh);
  playBalls.push({
    mesh: hoopsMesh,
    home: new T.Vector3(-32, 0.51, 9.5),
    velocity: new T.Vector3(),
    radius: 0.3,
  });

  const hideSpots: HideSpot[] = [
    { name: 'East Blue Lockers', position: point(7.2, -13.9) },
    { name: 'West Blue Lockers', position: point(-7.2, -13.9) },
    { name: 'Garden Hedge', position: point(-6.4, 37.5) },
    { name: 'Courtyard Bush', position: point(6.4, 15.0) },
  ];

  // These decorations are restored from mission IDs when loading a save.
  const rewardSigns: Record<number, [string, number, number, number, number, number, string]> = {
    4: ['FREE PIZZA DAY!', -34, 2.7, -28.15, 8, 2.4, '#ca3939'],
    10: ['FROG DANCE CLUB', 0, 3.6, -27, 5.4, 1.08, '#007864'],
    12: ['CONFETTI ZONE', -19, 3.77, -30, 5.4, 0.92, '#8941aa'],
    14: ['MOUSTACHE CLUB', 19, 2.22, -33.4, 6.4, 2.38, '#953761'],
    28: ['SNOW DAY ALL WEEK!', 0, 4, -13.45, 7.7, 1.35, '#2550aa'],
    51: ['ART SHOW OPEN', -24, 2.68, -73.62, 7.5, 2.24, '#a54163'],
    54: ['ROBOT DISCO', 12, 2.68, -73.62, 7.5, 2.24, '#8c389a'],
    56: ['GLOW MOON', 24, 2.68, -73.62, 7.5, 2.24, '#3a458f'],
    57: ['EXTRA RECESS!', 0, 2.68, -73.62, 7.5, 2.24, '#de6447'],
  };
  const showReward = (id: number) => {
    if (id === 66) upper.restored.visible = true;
    const reward = rewardSigns[id];
    if (reward) sign(scene, ...reward);
    if (id === 5 || id === 34) waterRings.scale.set(1.16, 1.5, 1.16);
    if (id === 60) {
      const rainbow = new Shapes();
      for (let k = 0; k < 5; k++)
        for (let j = 0; j <= 20; j++) {
          const radius = 4 + k * 0.42;
          rainbow.oval(
            Math.cos((j * Math.PI) / 20) * radius,
            0.6 + Math.sin((j * Math.PI) / 20) * radius,
            -82,
            0.48,
            0.33,
            0.22,
            themes[k]!,
          );
        }
      rainbow.bake(scene, false);
    }
  };

  const wingWaypoints = [
    point(-24, -54),
    point(-12, -54),
    point(0, -54),
    point(0, -67),
    point(0, -54),
    point(12, -54),
    point(24, -54),
    point(12, -54),
    point(0, -54),
    point(-12, -54),
  ];
  const npcWaypoints = [
    point(-1.5, -8.75),
    point(-17, -10),
    point(-20, 0),
    point(-20, 16),
    point(-5, 22),
    point(0, 36),
    point(5, 22),
    point(20, 16),
    point(17, 0),
    point(14, -10),
  ];

  return {
    scene,
    upper,
    showReward,
    landmarks,
    blockers,
    npcWaypoints,
    wingWaypoints,
    sun,
    ambient,
    sunOrb,
    skyDome,
    clouds,
    waterRings,
    flags,
    clockHourHand,
    clockMinuteHand,
    lamps,
    lampBulbMat,
    windowGlassMat,
    petals,
    bouncePads,
    playBalls,
    hideSpots,
  };
}

export function floorHeight(p: T.Vector3) {
  if (p.x >= 18.82 && p.x <= 22.48 && p.z <= -8.5 && p.z >= -18.5) return 0.15 + (4.19 * (-p.z - 8.5)) / 10;
  if (upstairs(p.x, p.y, p.z)) return upstairsY;
  if (p.x < -26.5 && p.x > -41.5 && p.z > 4.3 && p.z < 11.75) return 0.21;
  return 0.15;
}

export function resolveCollision(p: T.Vector3, blockers: Blocker[], r = 0.55) {
  p.x = T.MathUtils.clamp(p.x, -58, 58);
  p.z = T.MathUtils.clamp(p.z, -93, 97);
  for (const b of blockers) {
    if (p.y + (b.bottom && b.bottom > 3.7 ? 0.66 : 0) >= (b.top ?? 6) || p.y + 2.23 <= (b.bottom ?? 0)) continue;
    const dx = p.x - b.x,
      dz = p.z - b.z;
    const ox = b.width / 2 + r - Math.abs(dx),
      oz = b.depth / 2 + r - Math.abs(dz);
    if (ox <= 0 || oz <= 0) continue;
    if (ox < oz) p.x += dx < 0 ? -ox : ox;
    else p.z += dz < 0 ? -oz : oz;
  }
}

const ray = new T.Ray(),
  hit = new T.Vector3(),
  bounds = new T.Box3();
export function clearance(origin: T.Vector3, dir: T.Vector3, distance: number, blocks: Blocker[]) {
  ray.set(origin, dir);
  for (const b of blocks) {
    // Reject distant rectangles before testing the full 3D ray.
    if (
      Math.abs(origin.x - b.x) > b.width / 2 + distance + 0.3 ||
      Math.abs(origin.z - b.z) > b.depth / 2 + distance + 0.3
    )
      continue;
    bounds.min.set(b.x - b.width / 2 - 0.09, (b.bottom ?? 0) - 0.09, b.z - b.depth / 2 - 0.09);
    bounds.max.set(b.x + b.width / 2 + 0.09, (b.top ?? 6) + 0.09, b.z + b.depth / 2 + 0.09);
    if (ray.intersectBox(bounds, hit)) distance = Math.min(distance, hit.distanceTo(origin) - 0.16);
  }
  return Math.max(0.25, distance);
}
