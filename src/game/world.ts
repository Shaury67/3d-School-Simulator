import * as THREE from 'three';

export type Landmark = { name: string; position: THREE.Vector3; kind: 'building' | 'activity' | 'secret' };
export type Blocker = { x: number; z: number; width: number; depth: number };

const colors = {
  grass: 0x7dbb77,
  path: 0xd9d3be,
  wall: 0xffe6bd,
  roof: 0xcf7454,
  trim: 0x4c647c,
  accent: 0xf2bc59,
};

function box(
  parent: THREE.Object3D,
  size: [number, number, number],
  position: [number, number, number],
  color: THREE.ColorRepresentation,
  options: { roughness?: number; transparent?: boolean; opacity?: number } = {},
): THREE.Mesh {
  const material = new THREE.MeshStandardMaterial({ color, roughness: options.roughness ?? 0.82 });
  if (options.transparent !== undefined) material.transparent = options.transparent;
  if (options.opacity !== undefined) material.opacity = options.opacity;
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function flatLabel(parent: THREE.Object3D, text: string, position: [number, number, number], color = '#17334b'): void {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const context = canvas.getContext('2d');
  if (!context) return;
  context.fillStyle = '#fff4d8';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.strokeStyle = '#d6a85d';
  context.lineWidth = 9;
  context.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);
  context.fillStyle = color;
  context.font = 'bold 42px system-ui, sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(text.toUpperCase(), canvas.width / 2, canvas.height / 2, 470);
  const texture = new THREE.CanvasTexture(canvas);
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(5.4, 1.35),
    new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide }),
  );
  sign.position.set(...position);
  parent.add(sign);
}

function tree(parent: THREE.Object3D, x: number, z: number, scale = 1): void {
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.23 * scale, 0.34 * scale, 2.2 * scale, 7),
    new THREE.MeshStandardMaterial({ color: 0x805034, roughness: 1 }),
  );
  trunk.position.set(x, 1.1 * scale, z);
  parent.add(trunk);
  const crown = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.45 * scale, 1),
    new THREE.MeshStandardMaterial({ color: [0x4f9767, 0x6daa71, 0x47855e][Math.floor(Math.random() * 3)], roughness: 0.95 }),
  );
  crown.position.set(x, 3 * scale, z);
  crown.castShadow = true;
  parent.add(crown);
}

function bench(parent: THREE.Object3D, x: number, z: number, rotation = 0): void {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotation;
  box(group, [2.4, 0.16, 0.7], [0, 0.72, 0], 0x95653b);
  box(group, [2.4, 0.62, 0.14], [0, 1.06, -0.29], 0xa97745);
  for (const dx of [-0.88, 0.88]) box(group, [0.14, 0.68, 0.14], [dx, 0.36, 0], 0x445462);
  parent.add(group);
}

function classroom(parent: THREE.Object3D, x: number, z: number, label: string, tint: number): void {
  const width = 8.5;
  const depth = 11;
  box(parent, [width, 0.22, depth], [x, 0.11, z], 0xf0dfbf);
  box(parent, [width, 4.2, 0.35], [x, 2.1, z - depth / 2], colors.wall);
  box(parent, [0.35, 4.2, depth], [x - width / 2, 2.1, z], colors.wall);
  box(parent, [0.35, 4.2, depth], [x + width / 2, 2.1, z], colors.wall);
  box(parent, [width, 0.55, depth], [x, 4.5, z], colors.roof);
  for (const wx of [-2.7, 2.7]) {
    box(parent, [1.65, 1.45, 0.12], [x + wx, 2.6, z - depth / 2 + 0.25], 0x83cbe0);
    box(parent, [1.8, 0.08, 0.16], [x + wx, 3.34, z - depth / 2 + 0.2], 0xffffff);
  }
  box(parent, [2.7, 1.2, 0.14], [x, 2.1, z + depth / 2 - 0.35], 0x397d78);
  for (let row = 0; row < 2; row++) {
    for (let col = -1; col <= 1; col++) {
      const deskX = x + col * 2.15;
      const deskZ = z + 0.1 + row * 2.5;
      box(parent, [1.25, 0.16, 0.85], [deskX, 0.9, deskZ], tint);
      box(parent, [0.12, 0.72, 0.12], [deskX - 0.45, 0.43, deskZ - 0.28], 0x485767);
      box(parent, [0.12, 0.72, 0.12], [deskX + 0.45, 0.43, deskZ - 0.28], 0x485767);
      box(parent, [0.12, 0.72, 0.12], [deskX - 0.45, 0.43, deskZ + 0.28], 0x485767);
      box(parent, [0.12, 0.72, 0.12], [deskX + 0.45, 0.43, deskZ + 0.28], 0x485767);
    }
  }
  flatLabel(parent, label, [x, 2.7, z - depth / 2 + 0.34]);
}

function buildingShell(parent: THREE.Object3D, x: number, z: number, width: number, depth: number, label: string, color = colors.wall): void {
  box(parent, [width, 0.25, depth], [x, 0.12, z], 0xe7d8bd);
  box(parent, [width, 5.2, 0.45], [x, 2.6, z - depth / 2], color);
  box(parent, [0.45, 5.2, depth], [x - width / 2, 2.6, z], color);
  box(parent, [0.45, 5.2, depth], [x + width / 2, 2.6, z], color);
  box(parent, [width, 0.5, depth], [x, 5.25, z], colors.roof);
  flatLabel(parent, label, [x, 2.9, z - depth / 2 + 0.26]);
  for (let wx = -width / 2 + 1.5; wx < width / 2 - 1; wx += 3) {
    box(parent, [1.15, 1.4, 0.09], [x + wx, 3.9, z - depth / 2 + 0.27], 0x86c8dd);
    box(parent, [1.28, 0.08, 0.12], [x + wx, 4.62, z - depth / 2 + 0.23], 0xffffff);
  }
}

function roomInterior(parent: THREE.Object3D, x: number, z: number, furnishing: string): void {
  if (furnishing === 'library') {
    for (const dx of [-2.5, 0, 2.5]) {
      box(parent, [0.35, 2.7, 5], [x + dx, 1.4, z], 0x886141);
      for (let shelf = 0; shelf < 4; shelf++) {
        box(parent, [0.4, 0.08, 4.6], [x + dx, 0.48 + shelf * 0.63, z], 0xc49b61);
        for (let book = -2; book <= 2; book++) box(parent, [0.2, 0.42, 0.48], [x + dx + 0.22, 0.73 + shelf * 0.63, z + book * 0.78], [0xd96855, 0x65a39b, 0xe6b84f][(book + shelf + 8) % 3]);
      }
    }
  } else if (furnishing === 'cafeteria') {
    for (const dx of [-2, 2]) {
      for (const dz of [-2, 2]) {
        box(parent, [2.1, 0.15, 1.2], [x + dx, 0.95, z + dz], 0xd87e50);
        for (const legX of [-0.8, 0.8]) box(parent, [0.1, 0.9, 0.1], [x + dx + legX, 0.45, z + dz], 0x526576);
      }
    }
    box(parent, [6, 1, 0.5], [x, 0.5, z + 4.7], 0x9e6745);
  } else if (furnishing === 'office') {
    box(parent, [2.2, 0.2, 1.1], [x, 1, z + 3], 0x805c3c);
    box(parent, [1.7, 0.35, 0.95], [x, 0.38, z + 1.1], 0x7154a0);
    for (const dx of [-2.5, 2.5]) box(parent, [1.3, 0.8, 1.3], [x + dx, 0.4, z - 2], 0x4f9a99);
  } else {
    for (const dx of [-2.7, 2.7]) box(parent, [0.12, 1.7, 0.18], [x + dx, 0.88, z + 2.7], 0x62798b);
    box(parent, [4.6, 0.18, 0.2], [x, 1.45, z + 2.7], 0x8799a6);
  }
}

export type SchoolWorld = {
  scene: THREE.Scene;
  landmarks: Landmark[];
  blockers: Blocker[];
  npcWaypoints: THREE.Vector3[];
  interactive: Array<{ name: string; position: THREE.Vector3; kind: MissionKindLike }>;
};

type MissionKindLike = 'collect' | 'interact' | 'prank' | 'competition' | 'secret' | 'chase';

export function createSchoolWorld(): SchoolWorld {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9dd4e5);
  scene.fog = new THREE.Fog(0x9dd4e5, 85, 210);
  const landmarks: Landmark[] = [];
  const blockers: Blocker[] = [];
  const interactive: SchoolWorld['interactive'] = [];
  const addLandmark = (name: string, x: number, z: number, kind: Landmark['kind'] = 'activity') => {
    landmarks.push({ name, position: new THREE.Vector3(x, 0, z), kind });
  };

  const ambient = new THREE.HemisphereLight(0xe9f7ff, 0x617a5f, 2.05);
  scene.add(ambient);
  const sun = new THREE.DirectionalLight(0xffedcb, 3.15);
  sun.position.set(-34, 55, 28);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -85;
  sun.shadow.camera.right = 85;
  sun.shadow.camera.top = 85;
  sun.shadow.camera.bottom = -85;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), new THREE.MeshStandardMaterial({ color: colors.grass, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  box(scene, [116, 0.09, 8], [0, 0.06, 0], colors.path);
  box(scene, [10, 0.1, 112], [0, 0.08, -6], colors.path);
  box(scene, [78, 0.08, 4], [0, 0.07, -48], colors.path);
  box(scene, [62, 0.08, 3], [0, 0.07, 27], 0x777e82);
  for (let i = -7; i <= 7; i++) box(scene, [0.22, 0.04, 2.1], [i * 3.4, 0.15, 27], 0xf2e5ad);

  // The main school has a walk-through front corridor and separately furnished rooms.
  box(scene, [50, 0.2, 25], [0, 0.1, -28], 0xf1dfbd);
  box(scene, [0.5, 5.3, 25], [-25, 2.65, -28], colors.wall);
  box(scene, [0.5, 5.3, 25], [25, 2.65, -28], colors.wall);
  box(scene, [50, 5.3, 0.5], [0, 2.65, -40.5], colors.wall);
  box(scene, [18, 5.3, 0.5], [-16, 2.65, -15.5], colors.wall);
  box(scene, [18, 5.3, 0.5], [16, 2.65, -15.5], colors.wall);
  box(scene, [14, 1.6, 0.24], [0, 4.1, -15.22], 0x8dc9df);
  for (let x = -21; x < 22; x += 3) {
    box(scene, [1.2, 1.45, 0.12], [x, 3.7, -15.2], 0x89cce1);
    box(scene, [1.3, 0.08, 0.14], [x, 4.45, -15.19], 0xffffff);
  }
  flatLabel(scene, 'Willow Creek High', [0, 2.9, -15.14], '#153b5c');

  const roomXs = [-19, -9.5, 0, 9.5, 19];
  const roomNames = ['Classroom', 'Library', 'Computer Lab', 'Science Lab', 'Staff Room'];
  const fixtures = ['class', 'library', 'class', 'class', 'office'];
  for (let i = 0; i < roomXs.length; i++) {
    const x = roomXs[i]!;
    // Doors are intentionally open: the gaps connect each interior to the corridor.
    const wallLeft = x - 4.75;
    if (i > 0) box(scene, [0.3, 4.3, 10.1], [wallLeft, 2.15, -28], colors.wall);
    classroom(scene, x, -28, roomNames[i]!, [0x966746, 0x966746, 0x6e8799, 0x6e8799, 0x966746][i]!);
    roomInterior(scene, x, -28, fixtures[i]!);
    addLandmark(roomNames[i]!, x, -19.2, 'building');
    interactive.push({ name: roomNames[i]!, position: new THREE.Vector3(x, 0, -19.1), kind: 'interact' });
  }

  // Open-roof cutaway floors make room interiors visible while leaving the school fully explorable.
  for (let step = 0; step < 12; step++) {
    const rise = (step / 11) * 3.9;
    const z = -9.1 - step * 0.73;
    box(scene, [3.2, 0.18, 0.78], [20.5, rise + 0.1, z], 0xc98d55);
    box(scene, [0.1, rise + 0.3, 0.1], [18.8, (rise + 0.3) / 2, z], 0x5e7180);
    box(scene, [0.1, rise + 0.3, 0.1], [22.2, (rise + 0.3) / 2, z], 0x5e7180);
  }
  box(scene, [9.5, 0.2, 3.8], [20.5, 4.05, -20.1], 0xe9dcc3);
  box(scene, [8.5, 0.2, 11], [20, 4.15, -28], 0xf1dfbd);
  box(scene, [8.5, 4.2, 0.35], [20, 6.25, -33.5], colors.wall);
  box(scene, [0.35, 4.2, 11], [15.75, 6.25, -28], colors.wall);
  box(scene, [0.35, 4.2, 11], [24.25, 6.25, -28], colors.wall);
  box(scene, [2.7, 1.2, 0.14], [20, 6.2, -33.26], 0x397d78);
  flatLabel(scene, 'Upper Study Hall', [20, 6.65, -33.25]);
  for (const deskX of [17.5, 20, 22.5]) {
    box(scene, [1.4, 0.16, 0.9], [deskX, 4.98, -27], 0x966746);
    box(scene, [0.12, 0.66, 0.12], [deskX - 0.5, 4.62, -27.3], 0x485767);
    box(scene, [0.12, 0.66, 0.12], [deskX + 0.5, 4.62, -27.3], 0x485767);
    box(scene, [0.12, 0.66, 0.12], [deskX - 0.5, 4.62, -26.7], 0x485767);
    box(scene, [0.12, 0.66, 0.12], [deskX + 0.5, 4.62, -26.7], 0x485767);
  }
  addLandmark('Upper Corridor', 20.5, -20.1, 'building');
  addLandmark('Staircase', 20.5, -11.2, 'activity');
  interactive.push({ name: 'Upper Corridor', position: new THREE.Vector3(20.5, 4, -20.1), kind: 'interact' });

  // Student destinations and interior spaces around the campus.
  buildingShell(scene, -34, -22, 14, 17, 'Cafeteria', 0xffe0ad);
  roomInterior(scene, -34, -22, 'cafeteria');
  addLandmark('Cafeteria', -34, -12, 'building');
  interactive.push({ name: 'Cafeteria', position: new THREE.Vector3(-34, 0, -12), kind: 'interact' });
  buildingShell(scene, 34, -22, 14, 17, 'Principal Office', 0xf1d3b9);
  roomInterior(scene, 34, -22, 'office');
  addLandmark('Principal Office', 34, -12, 'building');
  interactive.push({ name: 'Principal Office', position: new THREE.Vector3(34, 0, -12), kind: 'interact' });
  buildingShell(scene, -34, -1, 14, 14, 'Gymnasium', 0xffe0ad);
  addLandmark('Basketball Court', -34, 8, 'activity');
  box(scene, [12, 0.12, 11], [-34, 0.12, 7], 0x8cb1ba);
  for (const x of [-39, -29]) {
    box(scene, [0.13, 3.1, 0.13], [x, 1.7, 1], 0x4a6171);
    box(scene, [3, 0.12, 2], [x, 3.3, 2], 0xffffff, { transparent: true, opacity: 0.58 });
    box(scene, [1.2, 0.1, 0.13], [x, 2.8, 2.8], 0xf0b552);
  }
  interactive.push({ name: 'Basketball Court', position: new THREE.Vector3(-34, 0, 7), kind: 'competition' });
  buildingShell(scene, 34, -1, 14, 14, 'Arts & Assembly', 0xf0d6ed);
  addLandmark('Assembly Ground', 34, 8, 'activity');
  interactive.push({ name: 'Assembly Ground', position: new THREE.Vector3(34, 0, 8), kind: 'interact' });
  buildingShell(scene, -34, 18, 14, 12, 'Science Annex', 0xcbe5d8);
  roomInterior(scene, -34, 18, 'class');
  addLandmark('Science Lab', -34, 24, 'building');
  interactive.push({ name: 'Science Lab', position: new THREE.Vector3(-34, 0, 22), kind: 'interact' });
  buildingShell(scene, 34, 18, 14, 12, 'Garden House', 0xf0dfbd);
  roomInterior(scene, 34, 18, 'library');
  addLandmark('Secret Room', 34, 24, 'secret');
  interactive.push({ name: 'Secret Room', position: new THREE.Vector3(34, 0, 22), kind: 'secret' });

  // Outdoor sports and garden areas.
  box(scene, [39, 0.1, 27], [0, 0.1, 72], 0x79a77b);
  box(scene, [31, 0.05, 0.2], [0, 0.18, 72], 0xf8f2d5);
  box(scene, [0.2, 0.05, 23], [0, 0.18, 72], 0xf8f2d5);
  for (const x of [-17, 17]) {
    box(scene, [0.18, 0.05, 24], [x, 0.18, 72], 0xf8f2d5);
    box(scene, [4, 2.3, 0.2], [x, 1.3, 72], 0xffffff);
  }
  addLandmark('Football Ground', 0, 69, 'activity');
  interactive.push({ name: 'Football Ground', position: new THREE.Vector3(0, 0, 66), kind: 'competition' });
  for (const [x, z] of [[-48, 4], [-48, 11], [-48, 18], [-22, 36], [22, 36], [47, -3], [47, 5], [47, 14], [-19, 88], [18, 89], [44, 71], [-45, 67]] as const) {
    tree(scene, x, z, 0.85 + Math.random() * 0.35);
  }
  for (const [x, z, rotation] of [[-19, 6, 0], [19, 6, Math.PI], [-15, 38, Math.PI / 2], [14, 38, Math.PI / 2], [-46, -35, 0], [46, -35, 0]] as const) bench(scene, x, z, rotation);

  // Flowers and a small fountain make a recognizable central garden destination.
  const fountain = new THREE.Mesh(
    new THREE.CylinderGeometry(3.2, 3.5, 0.7, 16),
    new THREE.MeshStandardMaterial({ color: 0xa4b9bd, roughness: 0.55 }),
  );
  fountain.position.set(0, 0.35, 43);
  scene.add(fountain);
  const water = new THREE.Mesh(
    new THREE.CylinderGeometry(2.6, 2.6, 0.15, 16),
    new THREE.MeshStandardMaterial({ color: 0x6ec4d3, roughness: 0.3, metalness: 0.15 }),
  );
  water.position.set(0, 0.77, 43);
  scene.add(water);
  for (let i = 0; i < 32; i++) {
    const angle = (i / 32) * Math.PI * 2;
    const flower = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 8, 6),
      new THREE.MeshStandardMaterial({ color: [0xf08a89, 0xffd26e, 0xe7a6dc][i % 3] }),
    );
    flower.position.set(Math.cos(angle) * 7.3, 0.42, 43 + Math.sin(angle) * 7.3);
    scene.add(flower);
  }
  addLandmark('Garden', 0, 43, 'activity');
  interactive.push({ name: 'Garden', position: new THREE.Vector3(0, 0, 43), kind: 'interact' });
  addLandmark('Main Entrance', 0, -8, 'activity');
  addLandmark('East Corridor', 20, -8, 'activity');
  addLandmark('Upper Corridor', -15, -4, 'activity');
  addLandmark('Parking Area', 0, 27, 'activity');
  addLandmark('Secret Passage', -22, -9, 'secret');
  interactive.push({ name: 'Secret Passage', position: new THREE.Vector3(-22, 0, -9), kind: 'secret' });

  // Simple, deterministic campus bounds and building walls for custom collision.
  blockers.push(
    { x: 0, z: -40.5, width: 50, depth: 0.7 },
    { x: -25, z: -28, width: 0.7, depth: 25 },
    { x: 25, z: -28, width: 0.7, depth: 25 },
    { x: -16, z: -15.5, width: 18, depth: 0.5 },
    { x: 16, z: -15.5, width: 18, depth: 0.5 },
    { x: -41, z: -22, width: 0.6, depth: 17 },
    { x: -27, z: -22, width: 0.6, depth: 17 },
    { x: -34, z: -30.5, width: 14, depth: 0.6 },
    { x: 27, z: -22, width: 0.6, depth: 17 },
    { x: 41, z: -22, width: 0.6, depth: 17 },
    { x: 34, z: -30.5, width: 14, depth: 0.6 },
  );

  return {
    scene,
    landmarks,
    blockers,
    npcWaypoints: [
      new THREE.Vector3(-20, 0, -8),
      new THREE.Vector3(20, 0, -8),
      new THREE.Vector3(-34, 0, 5),
      new THREE.Vector3(0, 0, 43),
      new THREE.Vector3(34, 0, 8),
      new THREE.Vector3(0, 0, 67),
      new THREE.Vector3(-34, 0, 23),
    ],
    interactive,
  };
}

export function createStudent(outfit: number, scale = 1): THREE.Group {
  const person = new THREE.Group();
  person.scale.setScalar(scale);
  const colorsByOutfit = [0x405e96, 0x9c5e87, 0x4f8e71, 0xd18c45, 0x5b70a8];
  const shirtColor = colorsByOutfit[outfit % colorsByOutfit.length]!;
  const shirt = new THREE.Mesh(new THREE.CapsuleGeometry(0.43, 0.78, 4, 8), new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.74 }));
  shirt.position.y = 1.28;
  shirt.castShadow = true;
  person.add(shirt);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 10), new THREE.MeshStandardMaterial({ color: 0xe6b48c, roughness: 0.86 }));
  head.position.y = 2.1;
  head.castShadow = true;
  person.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.55), new THREE.MeshStandardMaterial({ color: 0x48352e, roughness: 1 }));
  hair.position.y = 2.18;
  hair.castShadow = true;
  person.add(hair);
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.5, 3, 6), new THREE.MeshStandardMaterial({ color: 0x405069 }));
    leg.position.set(side * 0.2, 0.4, 0);
    leg.castShadow = true;
    person.add(leg);
  }
  return person;
}

export function resolveCollision(position: THREE.Vector3, blockers: Blocker[], radius = 0.55): void {
  position.x = THREE.MathUtils.clamp(position.x, -58, 58);
  position.z = THREE.MathUtils.clamp(position.z, -57, 97);
  for (const blocker of blockers) {
    const minX = blocker.x - blocker.width / 2 - radius;
    const maxX = blocker.x + blocker.width / 2 + radius;
    const minZ = blocker.z - blocker.depth / 2 - radius;
    const maxZ = blocker.z + blocker.depth / 2 + radius;
    if (position.x > minX && position.x < maxX && position.z > minZ && position.z < maxZ) {
      const overlapX = Math.min(position.x - minX, maxX - position.x);
      const overlapZ = Math.min(position.z - minZ, maxZ - position.z);
      if (overlapX < overlapZ) position.x += position.x - minX < maxX - position.x ? -overlapX : overlapX;
      else position.z += position.z - minZ < maxZ - position.z ? -overlapZ : overlapZ;
    }
  }
}
