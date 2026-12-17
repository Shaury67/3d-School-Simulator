import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Stylized matte-cartoon surface: clean soft highlights without plastic glare.
export const paint = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.82,
  metalness: 0.04,
});

const sample = new T.Color();
const shaded = new T.Color();
const skyTint = new T.Color(0xfffdf2);
const shadowTint = new T.Color(0x2d4375);
const transform = new T.Object3D();
const cube = new T.BoxGeometry();
const ball = new T.IcosahedronGeometry(1, 1);
const tube = new T.CylinderGeometry(1, 1, 1, 12);

// Bake rigid pieces into spatial batches with directional cartoon vertex shading.
export class Shapes {
  private batches = new Map<string, T.BufferGeometry[]>();
  constructor(private grouped = false) {}

  piece(
    geometry: T.BufferGeometry,
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rz = 0,
    rx = 0,
    ry = 0,
  ) {
    const key = this.grouped ? Math.round(x / 18) + ',' + Math.round(z / 18) : 'body';
    const parts = this.batches.get(key) ?? [];
    this.batches.set(key, parts);
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    transform.position.set(x, y, z);
    transform.scale.set(w, h, d);
    transform.rotation.set(rx, ry, rz);
    transform.updateMatrix();
    g.applyMatrix4(transform.matrix);
    g.deleteAttribute('uv');
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    const pos = g.getAttribute('position');
    const norm = g.getAttribute('normal');
    const rgb = new Float32Array(pos.count * 3);
    sample.setHex(color);
    for (let i = 0; i < pos.count; i++) {
      const ny = norm ? norm.getY(i) : 0;
      const nx = norm ? norm.getX(i) : 0;
      shaded.copy(sample);
      if (ny > 0.25) {
        shaded.lerp(skyTint, ny * 0.11);
      } else if (ny < -0.25) {
        shaded.lerp(shadowTint, -ny * 0.22);
      } else if (nx > 0.2) {
        shaded.lerp(skyTint, 0.045);
      } else if (nx < -0.2) {
        shaded.lerp(shadowTint, 0.07);
      }
      shaded.toArray(rgb, i * 3);
    }
    g.setAttribute('color', new T.BufferAttribute(rgb, 3));
    parts.push(g);
  }

  box = (x: number, y: number, z: number, w: number, h: number, d: number, c: number, rz = 0, rx = 0, ry = 0) =>
    this.piece(cube, c, x, y, z, w, h, d, rz, rx, ry);

  oval = (x: number, y: number, z: number, w: number, h: number, d: number, c: number, rz = 0) =>
    this.piece(ball, c, x, y, z, w, h, d, rz);

  cylinder = (x: number, y: number, z: number, r: number, h: number, c: number, rx = 0) =>
    this.piece(tube, c, x, y, z, r, h, r, 0, rx);

  bake(parent: T.Object3D, shadows = true, material: T.Material = paint) {
    for (const parts of this.batches.values()) {
      const mesh = new T.Mesh(mergeGeometries(parts), material);
      mesh.castShadow = shadows;
      mesh.receiveShadow = true;
      parent.add(mesh);
      for (const part of parts) part.dispose();
    }
    this.batches.clear();
  }
}
