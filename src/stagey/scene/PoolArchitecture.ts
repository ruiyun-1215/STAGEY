import * as THREE from 'three';
import { poolLayout as p } from '../config/poolVisualPresets';

// Closed top-facing coping ring; matches the simulation's rounded rectangle.
function roundedRect(w: number, h: number, r: number) {
  const points: THREE.Vector2[] = [];
  for (let c = 0; c < 4; c++) {
    const a = c * Math.PI / 2;
    const cx = (c === 0 || c === 3 ? 1 : -1) * (w - r);
    const cy = (c < 2 ? 1 : -1) * (h - r);
    for (let i = 0; i <= 16; i++) {
      const t = a + i * Math.PI / 32;
      points.push(new THREE.Vector2(cx + r * Math.cos(t), cy + r * Math.sin(t)));
    }
  }
  return points;
}
export function createPoolRim() {
  const outer = roundedRect(p.halfWidth + p.rimWidth, p.halfLength + p.rimWidth, p.cornerRadius + p.rimWidth);
  const inner = roundedRect(p.halfWidth, p.halfLength, p.cornerRadius);
  const shape = new THREE.Shape(outer);
  shape.holes.push(new THREE.Path(inner.reverse()));
  const geometry = new THREE.ShapeGeometry(shape);
  geometry.rotateX(-Math.PI / 2);
  const material = new THREE.MeshBasicMaterial({ color: p.rim });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.y = p.rimY + 0.002;
  mesh.userData.waterOpticsHidden = true;
  return mesh;
}
export function createPoolTiles() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Unable to create pool tile texture');
  ctx.fillStyle = p.grout;
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = p.tile;
  ctx.fillRect(3, 3, 250, 250);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  return texture;
}
