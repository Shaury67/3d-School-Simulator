import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const paint = new T.MeshLambertMaterial({ vertexColors: true });
const sample = new T.Color();
const transform = new T.Object3D();
const cube = new T.BoxGeometry();
const ball = new T.IcosahedronGeometry(1, 1);
const tube = new T.CylinderGeometry(1, 1, 1, 12);

// Bake rigid pieces into spatial batches. A whole facade costs one draw call.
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
    const rgb = new Float32Array(g.getAttribute('position').count * 3);
    sample.setHex(color);
    for (let i = 0; i < rgb.length; i += 3) sample.toArray(rgb, i);
    g.setAttribute('color', new T.BufferAttribute(rgb, 3));
    parts.push(g);
  }
  box = (x: number, y: number, z: number, w: number, h: number, d: number, c: number, rz = 0, rx = 0, ry = 0) =>
    this.piece(cube, c, x, y, z, w, h, d, rz, rx, ry);
  oval = (x: number, y: number, z: number, w: number, h: number, d: number, c: number, rz = 0) =>
    this.piece(ball, c, x, y, z, w, h, d, rz);
  cylinder = (x: number, y: number, z: number, r: number, h: number, c: number, rx = 0) =>
    this.piece(tube, c, x, y, z, r, h, r, 0, rx);
  bake(parent: T.Object3D, shadows = true) {
    for (const parts of this.batches.values()) {
      const mesh = new T.Mesh(mergeGeometries(parts), paint);
      mesh.castShadow = shadows;
      mesh.receiveShadow = true;
      parent.add(mesh);
      for (const part of parts) part.dispose();
    }
    this.batches.clear();
  }
}
