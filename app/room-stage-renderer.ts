import * as THREE from "three";
import type { RoomPart } from "./room-scene";

export type RoomView = { angle: number; elevation: number; zoom: number };

export const homeView: RoomView = { angle: 0.51, elevation: 0.6, zoom: 1 };

// Fit the actual projected room, including the garden or terrace, to the
// available viewport. The walls can be shorter than the floor underneath.
export function fitRoomCamera(
  camera: THREE.OrthographicCamera,
  width: number,
  height: number,
  view: RoomView,
  bounds: THREE.Box3,
  focus?: THREE.Vector3,
  radius = 2,
) {
  const aspect = width / height;
  const center = focus ?? bounds.getCenter(new THREE.Vector3());
  const direction = new THREE.Vector3().setFromSphericalCoords(
    26,
    Math.PI / 2 - view.elevation,
    view.angle,
  );
  camera.position.copy(center).add(direction);
  camera.lookAt(center);
  camera.updateMatrixWorld();
  const box = bounds.clone().applyMatrix4(camera.matrixWorldInverse);
  const size = box.getSize(new THREE.Vector3());
  const half = focus
    ? Math.max(radius, (radius * 1.15) / aspect) / view.zoom
    : (Math.max(size.y / 2, size.x / 2 / aspect) * 1.048) / view.zoom;
  camera.left = -half * aspect;
  camera.right = half * aspect;
  camera.top = half;
  camera.bottom = -half;
  camera.updateProjectionMatrix();
}

export function visitRoom(
  camera: THREE.PerspectiveCamera,
  aspect: number,
  view: RoomView,
  focus: THREE.Vector3,
  radius: number,
) {
  camera.aspect = aspect;
  camera.fov = Math.max(
    53,
    THREE.MathUtils.radToDeg(2 * Math.atan(0.53 / aspect)),
  );
  camera.zoom = view.zoom;
  camera.position
    .setFromSphericalCoords(
      radius * 1.98,
      Math.PI / 2 - view.elevation,
      view.angle,
    )
    .add(focus);
  camera.lookAt(focus);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}

export function findRoomPart(object: THREE.Object3D): RoomPart | undefined {
  let current: THREE.Object3D | null = object;
  while (current) {
    if (current.userData.part) return current.userData.part as RoomPart;
    current = current.parent;
  }
}

export function webglRoom() {
  const canvas = document.createElement("canvas");
  const options = {
    antialias: true,
    alpha: true,
    powerPreference: "low-power",
  } as const;
  if (!canvas.getContext("webgl2", options))
    throw new Error("WebGL 2 unavailable");
  const renderer = new THREE.WebGLRenderer({
    canvas,
    ...options,
  });
  renderer.setClearAlpha(0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.8));
  return renderer;
}

type Face = {
  a: number;
  b: number;
  c: number;
  color: number;
  focusColor: number;
  part?: RoomPart;
};

export function softwareRoom(canvas: HTMLCanvasElement, model: THREE.Group) {
  const context = canvas.getContext("2d", { alpha: true });
  if (!context) throw new Error("No 2D canvas available");
  const points: THREE.Vector3[] = [];
  const faces: Face[] = [];
  const light = new THREE.Vector3(-0.45, 0.85, 0.5).normalize();
  const normal = new THREE.Vector3();
  const arm = new THREE.Vector3();
  const tinted = new THREE.Color();
  const accent = new THREE.Color(0xd4a06d);
  model.updateWorldMatrix(true, true);
  model.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    const material = object.material as THREE.MeshStandardMaterial;
    const part = findRoomPart(object);
    if (!material.color) return;
    const coordinates = object.geometry.getAttribute("position");
    const colors = object.geometry.getAttribute("color");
    const indexes = object.geometry.getIndex();
    const offset = points.length;
    for (let vertex = 0; vertex < coordinates.count; vertex += 1) {
      points.push(
        new THREE.Vector3()
          .fromBufferAttribute(coordinates, vertex)
          .applyMatrix4(object.matrixWorld),
      );
    }
    const count = indexes?.count ?? coordinates.count;
    for (let index = 0; index < count; index += 3) {
      const a = offset + (indexes ? indexes.getX(index) : index);
      const b = offset + (indexes ? indexes.getX(index + 1) : index + 1);
      const c = offset + (indexes ? indexes.getX(index + 2) : index + 2);
      normal.subVectors(points[b], points[a]);
      arm.subVectors(points[c], points[a]);
      normal.cross(arm).normalize();
      const shade =
        0.72 +
        Math.max(0, normal.dot(light)) * 0.39 +
        Math.max(0, normal.y) * 0.13;
      if (colors)
        tinted.fromBufferAttribute(colors, a - offset).multiply(material.color);
      else tinted.copy(material.color);
      const color = tinted.multiplyScalar(shade).getHex();
      const focusColor = tinted.lerp(accent, 0.19).getHex();
      faces.push({ a, b, c, color, focusColor, part });
    }
  });
  const screen = points.map(() => new THREE.Vector3());
  let frame: ImageData;
  let depth: Float32Array;
  const ratio = Math.min(Math.max(devicePixelRatio || 1, 1.5), 2);
  return (
    camera: THREE.OrthographicCamera,
    width: number,
    height: number,
    focused?: RoomPart,
  ) => {
    const w = Math.max(1, Math.round(width * ratio));
    const h = Math.max(1, Math.round(height * ratio));
    if (!frame || canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      frame = context.createImageData(w, h);
      depth = new Float32Array(w * h);
    }
    const pixels = frame.data;
    pixels.fill(0);
    depth.fill(Infinity);
    for (const [index, vertex] of points.entries()) {
      const point = screen[index].copy(vertex).project(camera);
      point.x = (point.x * 0.5 + 0.5) * w - 0.5;
      point.y = (0.5 - point.y * 0.5) * h - 0.5;
    }
    // Depth varies over each triangle. Sorting by its centre can draw a
    // whole floor over a chair, especially when zoomed into a small area.
    for (const { a, b, c, color, focusColor, part } of faces) {
      const p = screen[a],
        q = screen[b],
        r = screen[c];
      const ax = q.x - p.x,
        ay = q.y - p.y,
        bx = r.x - p.x,
        by = r.y - p.y;
      const area = ax * by - ay * bx;
      if (area >= -0.001) continue;
      const left = Math.max(0, Math.ceil(Math.min(p.x, q.x, r.x)));
      const right = Math.min(w - 1, Math.floor(Math.max(p.x, q.x, r.x)));
      const top = Math.max(0, Math.ceil(Math.min(p.y, q.y, r.y)));
      const bottom = Math.min(h - 1, Math.floor(Math.max(p.y, q.y, r.y)));
      if (right < left || bottom < top) continue;
      const shade = part && part === focused ? focusColor : color;
      const du = by / area,
        dv = -ay / area;
      for (let y = top; y <= bottom; y++) {
        let u = ((left - p.x) * by - (y - p.y) * bx) / area;
        let v = ((y - p.y) * ax - (left - p.x) * ay) / area;
        for (let x = left; x <= right; x++, u += du, v += dv) {
          if (u < -1e-6 || v < -1e-6 || u + v > 1.000001) continue;
          const z = p.z + u * (q.z - p.z) + v * (r.z - p.z);
          const i = y * w + x;
          if (z >= depth[i]) continue;
          depth[i] = z;
          pixels[i * 4] = shade >> 16;
          pixels[i * 4 + 1] = (shade >> 8) & 255;
          pixels[i * 4 + 2] = shade & 255;
          pixels[i * 4 + 3] = 255;
        }
      }
    }
    context.putImageData(frame, 0, 0);
  };
}
