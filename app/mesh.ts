import {
  BoxGeometry, BufferGeometry, CylinderGeometry, Euler, Float32BufferAttribute,
  Matrix4, Quaternion, SphereGeometry, TorusGeometry, Vector3,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export type Point = [number, number, number];
export const halfPi = Math.PI / 2;
export const sides = [-1, 1];

// Batch all the surfaces of a rigid part, including its trim, in one draw call.
// The two material channels are ink coverage and accent type (paint or light).
export class Part {
  private pieces: BufferGeometry[] = [];

  add(shape: BufferGeometry, ink: number, at: Point = [0, 0, 0], rotation: Point = [0, 0, 0], accent = 0) {
    const geometry = shape.index ? shape.toNonIndexed() : shape;
    geometry.applyMatrix4(new Matrix4().makeRotationFromEuler(new Euler(...rotation)));
    geometry.translate(...at);
    geometry.deleteAttribute("uv");
    const channels = new Float32Array(geometry.attributes.position.count * 2);
    for (let i = 0; i < channels.length; i += 2) {
      channels[i] = ink;
      channels[i + 1] = accent;
    }
    geometry.setAttribute("paint", new Float32BufferAttribute(channels, 2));
    this.pieces.push(geometry);
  }

  box(ink: number, at: Point, size: Point, rotation?: Point, accent?: number) {
    this.add(new BoxGeometry(...size), ink, at, rotation, accent);
  }

  cylinder(ink: number, at: Point, radius: number, height: number, axis: "x" | "y" | "z", accent?: number) {
    const rotation: Point = axis === "x" ? [0, 0, halfPi] : axis === "z" ? [halfPi, 0, 0] : [0, 0, 0];
    this.add(new CylinderGeometry(radius, radius, height, 36), ink, at, rotation, accent);
  }

  ring(ink: number, at: Point, radius: number, tube: number, axis: "x" | "y" | "z", accent?: number) {
    const rotation: Point = axis === "x" ? [0, halfPi, 0] : axis === "y" ? [halfPi, 0, 0] : [0, 0, 0];
    this.add(new TorusGeometry(radius, tube, 8, 40), ink, at, rotation, accent);
  }

  oval(ink: number, at: Point, size: Point) {
    this.add(new SphereGeometry(1, 20, 12).scale(...size), ink, at);
  }

  line(ink: number, radius: number, points: Point[], accent = 0) {
    for (let i = 1; i < points.length; i++) {
      const a = new Vector3(...points[i - 1]);
      const b = new Vector3(...points[i]);
      const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), b.clone().sub(a).normalize());
      const rod = new CylinderGeometry(radius, radius, a.distanceTo(b) + radius * .6, 8);
      this.add(rod.applyQuaternion(q), ink, a.lerp(b, .5).toArray(), undefined, accent);
    }
  }

  // Connect successive cross sections. Keeping the faces flat gives the
  // body panel creases and glass reflections clear changes in value.
  loft(ink: number, rows: Point[][], accent = 0) {
    const vertices: number[] = [];
    for (let i = 1; i < rows.length; i++) {
      const a = rows[i - 1], b = rows[i];
      for (let j = 1; j < a.length; j++) {
        vertices.push(...a[j - 1], ...a[j], ...b[j], ...a[j - 1], ...b[j], ...b[j - 1]);
      }
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(vertices, 3));
    geometry.computeVertexNormals();
    this.add(geometry, ink, undefined, undefined, accent);
  }

  build() {
    const result = mergeGeometries(this.pieces);
    this.pieces = [];
    return result;
  }
}
