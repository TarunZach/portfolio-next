import { Matrix4, Mesh, Vector3 } from "three";
import { contactStop, projectsStop } from "./experience";
import { makeScene } from "./scene";

// Run only during static export. Rasterize the same triangles into a small
// text buffer so the HTML can display each scene even without JavaScript.
export function staticViews() {
  const { scene, camera, pose } = makeScene();
  const columns = 200;
  const ramp = " .:;~+x%8#@M";
  const a = new Vector3(), b = new Vector3(), c = new Vector3();
  const transform = new Matrix4();

  return [0, 1, 4, projectsStop, contactStop, 0].map((progress, index) => {
    const driverView = index === 5;
    const rows = driverView ? 58 : 140;
    pose(progress, 1200, 1000, 0, -1, driverView ? 1 : 0);
    scene.updateMatrixWorld();
    const depth = new Float32Array(columns * rows).fill(Infinity);
    const buffer = new Array<string>(columns * rows).fill(" ");
    const points: Vector3[] = [];
    const tones: number[] = [];
    scene.traverseVisible(part => {
      if (!(part instanceof Mesh) || !part.geometry.hasAttribute("paint") || part.material.uniforms.fade.value > .5) return;
      const { position, paint } = part.geometry.attributes;
      transform.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(part.matrixWorld);
      for (let i = 0; i < position.count; i++) {
        const p = new Vector3().fromBufferAttribute(position, i).applyMatrix4(transform);
        p.x *= 600;
        p.y *= -500;
        points.push(p);
        if (i % 3 === 0) tones.push(paint.getX(i));
      }
    });

    // Fit the visible bounds with the 3:5 aspect ratio of Geist Mono.
    let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
    for (const p of points) {
      left = Math.min(left, p.x);
      right = Math.max(right, p.x);
      top = Math.min(top, p.y);
      bottom = Math.max(bottom, p.y);
    }
    // Crop the closer camera to the cabin for the non-animated toggle.
    if (driverView) {
      left = -600; right = 600; top = -235; bottom = 325;
    }
    const scale = Math.min((columns - 2) / (right - left), (rows - 2) / ((bottom - top) * .6));
    for (const p of points) {
      p.x = (p.x - (right + left) / 2) * scale + columns / 2;
      p.y = (p.y - top) * scale * .6 + 1;
    }

    for (let i = 0; i < points.length; i += 3) {
      a.copy(points[i]);
      b.copy(points[i + 1]);
      c.copy(points[i + 2]);
      const x0 = Math.max(0, Math.ceil(Math.min(a.x, b.x, c.x))), x1 = Math.min(columns - 1, Math.max(a.x, b.x, c.x));
      const y0 = Math.max(0, Math.ceil(Math.min(a.y, b.y, c.y))), y1 = Math.min(rows - 1, Math.max(a.y, b.y, c.y));
      b.sub(a);
      c.sub(a);
      const area = b.x * c.y - c.x * b.y;
      if (Math.abs(area) < 1e-6) continue;
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const u = ((x - a.x) * c.y - (y - a.y) * c.x) / area;
          const v = ((y - a.y) * b.x - (x - a.x) * b.y) / area;
          if (u < 0 || v < 0 || u + v > 1) continue;
          const z = a.z + u * b.z + v * c.z;
          const k = y * columns + x;
          if (z >= depth[k]) continue;
          depth[k] = z;
          const dither = ((x * 13 + y * 19) % 7) / 4;
          buffer[k] = ramp[Math.min(ramp.length - 1, Math.floor(tones[i / 3] * 11 + dither))];
        }
      }
    }

    return Array.from({ length: rows }, (_, y) =>
      buffer.slice(y * columns, (y + 1) * columns).join("").trimEnd(),
    ).join("\n").trimEnd();
  });
}
