import * as THREE from "three";
import type { RoomData } from "@/lib/workspace";
import {
  Furnishings,
  brass,
  cedar,
  clay,
  ivory,
  jade,
  plaster,
  taupe,
  travertine,
} from "./riad-floor-furnishings";
import { guestRoom, suiteStyle } from "./riad-floor-rooms";

const wingWidth = 10.4;
const wingCenter = 11.5;
const depth = 18.8;
const quarter = Math.PI / 2;

type Berth = { x: number; z: number; width: number; depth: number };
type Service = { id: string; level: string };

// Alternating wings keep the court open. Additional rooms subdivide each
// wing into bays, so the fifth and later room never occupy an existing slot.
function layout(rooms: RoomData[], level: string) {
  const slots = new Map<string, Berth>();
  const splits =
    level === "Terrasse"
      ? [0.36, 0.34]
      : level === "Étage 1"
        ? [0.61, 0.36]
        : [0.48, 0.42];
  for (const side of [-1, 1]) {
    const wing = rooms.filter((_, i) => (i % 2 ? 1 : -1) === side);
    const columns = Math.ceil(Math.sqrt(wing.length / 2));
    for (let column = 0; column < columns; column++) {
      const bay = wing.filter((_, i) => i % columns === column);
      const width = wingWidth / columns;
      const x = side * wingCenter - wingWidth / 2 + (column + 0.5) * width;
      let edge = -depth / 2;
      bay.forEach((room, i) => {
        const backFraction = splits[side === -1 ? 0 : 1];
        const d =
          bay.length === 2
            ? depth * (i ? 1 - backFraction : backFraction)
            : depth / bay.length;
        slots.set(room.id, { x, z: edge + d / 2, width, depth: d });
        edge += d;
      });
    }
  }
  return slots;
}

function courtyard(m: Furnishings, level: string, id: string) {
  const drop = level === "Patio" ? 0 : level === "Terrasse" ? 1.6 : 0.88;
  m.destination = id;
  m.place([0, -drop, 0], 0, () => {
    m.box(0, -0.12, 0, 10.5, 0.25, 11.19, plaster);
    m.pool(0, 0, 4.55, 8.06);
    for (const side of [-1, 1]) {
      m.box(side * 5.15, drop / 2, 0, 0.22, drop + 0.15, 11.2, clay);
      m.box(0, drop / 2, side * 5.46, 10.25, drop + 0.15, 0.22, clay);
      for (const end of [-1, 1]) {
        const x = side * 3.81,
          z = end * 4.12;
        m.box(x, 0.19, z, 2.02, 0.41, 1.97, 0xb4724c);
        m.box(x, 0.41, z, 2.09, 0.12, 2.04, travertine);
        m.box(x, 0.52, z, 1.88, 0.13, 1.86, 0x597538);
        m.palm(x, z, (end === 1 ? 3.17 : 4.33) + drop, end === 1 ? 1.5 : 1.92);
        for (let i = 0; i < 6; i++) {
          const dx = Math.cos((i * Math.PI) / 3) * 0.59;
          const dz = Math.sin((i * Math.PI) / 3) * 0.59;
          m.round(
            x + dx,
            0.82,
            z + dz,
            0.46,
            0.45,
            0.39,
            i % 2 ? 0x326647 : 0x79893f,
          );
          m.round(x + dx, 1.13, z + dz, 0.19, 0.16, 0.23, 0xce4565);
        }
        m.lounger(side * 3.83, end * 1.66, -side * quarter);
      }
      m.umbrella(side * 4.08, 0, 1.16);
    }
  });
  m.destination = "";
  for (const side of [-1, 1]) {
    const x = side * 5.68;
    m.box(x, -0.09, 0, 1.23, 0.2, depth, travertine);
    for (let j = -9; j <= 9; j++) {
      m.box(
        x,
        0.026,
        j * 0.96,
        0.32,
        0.027,
        0.32,
        j % 2 ? jade : clay,
        0,
        Math.PI / 4,
      );
    }
    if (drop) {
      for (let i = -8; i <= 8; i++)
        m.box(side * 5.11, 0.42, i * 0.65, 0.1, 0.83, 0.1, cedar);
      m.box(side * 5.11, 0.87, 0, 0.17, 0.15, 10.55, cedar);
      m.box(side * 5.11, 0.29, 0, 0.11, 0.09, 10.55, brass);
    } else {
      m.place([side * 5.1, 0, 0], -side * quarter, () =>
        m.arcade(0, 0, 5, 2.09),
      );
    }
  }
}

function department(m: Furnishings, id: string, front: boolean) {
  m.destination = id;
  m.box(0, -0.1, 0, 10.1, 0.21, 3.87, id === "restaurant" ? taupe : travertine);
  if (!front && id !== "salon") {
    m.box(0, 1.4, -1.88, 10.18, 2.82, 0.17, clay);
    m.box(0, 2.83, -1.88, 10.19, 0.21, 0.27, ivory);
  }
  switch (id) {
    case "reception":
      m.rug(0, 0.32, 5.56, 2.52, jade);
      m.box(0, 0.65, 0, 4.58, 1.23, 0.86, cedar);
      m.box(0, 1.29, 0, 4.86, 0.14, 1, plaster);
      for (let i = -5; i <= 5; i++)
        m.box(i * 0.41, 0.65, 0.45, 0.07, 1.19, 0.08, brass);
      m.box(0, 1.39, 0, 0.67, 0.05, 0.39, ivory);
      for (const i of [-1, 1]) {
        m.tree(i * 3.85, 0.14, 1.86, true);
        m.drum(i * 1.96, 1.57, 0, 0.11, 0.41, brass);
        m.drum(i * 1.96, 1.91, 0, 0.33, 0.39, ivory, 0.68, 8);
      }
      m.arcade(0, -1.47, 4, 2.28);
      break;
    case "cuisine":
      m.box(0, 0.57, -1.16, 9.32, 1.15, 1.19, jade);
      m.box(0, 1.17, -1.16, 9.4, 0.11, 1.26, ivory);
      m.box(0, 0.57, 0.81, 6.52, 1.03, 1.48, cedar);
      m.box(0, 1.13, 0.81, 6.66, 0.15, 1.53, plaster);
      for (let i = -3; i <= 3; i++) {
        m.drum(i * 1.17, 1.41, -1.13, 0.34, 0.41, i % 2 ? taupe : brass);
        m.drum(i * 1.17, 1.64, -1.13, 0.35, 0.05, cedar);
        m.drum(i * 0.83, 1.28, 0.81, 0.32, 0.12, ivory);
        m.round(i * 0.83, 1.4, 0.81, 0.22, 0.17, 0.2, i % 2 ? clay : 0x83933c);
      }
      break;
    case "linge":
      for (let i = -2; i <= 2; i++) {
        m.box(i * 1.78, 0.81, -0.99, 1.69, 1.62, 1.38, ivory);
        m.rod(
          [i * 1.78, 0.78, -0.32],
          [i * 1.78, 0.78, -0.21],
          0.57,
          0x436767,
          1,
          14,
        );
        m.rod(
          [i * 1.78, 0.78, -0.21],
          [i * 1.78, 0.78, -0.17],
          0.43,
          0x8daab2,
          1,
          14,
        );
      }
      m.box(0, 0.49, 1.09, 6.2, 0.94, 1.18, cedar);
      for (let i = -2; i <= 2; i++) {
        for (let j = 0; j <= 2; j++)
          m.box(
            i * 1.21,
            1.09 + j * 0.19,
            1.09,
            1.01,
            0.17,
            0.84,
            j % 2 ? 0x99b9b4 : ivory,
          );
      }
      break;
    case "maintenance":
      for (const side of [-1, 1]) {
        m.box(side * 2.38, 0.66, -0.23, 3.89, 1.31, 1.39, 0x566e64);
        m.box(side * 2.38, 1.32, -0.23, 4.06, 0.14, 1.52, cedar);
        for (let j = 0; j < 3; j++) {
          m.box(side * 2.38, 0.28 + j * 0.4, 0.49, 3.69, 0.32, 0.09, 0x84a399);
          m.box(side * 2.38, 0.28 + j * 0.4, 0.55, 1.04, 0.09, 0.09, brass);
        }
        m.box(side * 3.22, 1.71, -0.23, 1.09, 0.61, 0.87, clay);
        m.box(side * 3.22, 2.05, -0.23, 0.58, 0.13, 0.19, cedar);
        m.drum(side * 1.53, 0.48, 1.22, 0.43, 0.87, taupe);
      }
      break;
    case "salon":
      for (const side of [-1, 1]) {
        m.rug(side * 2.41, 0.13, 4.49, 3.14, clay);
        m.divan(side * 2.41, -1.16, 0, jade, 3.41);
        m.divan(side * 4.35, 0.35, -side * quarter, jade, 2.29);
        m.tea(side * 2.42, 0.31);
      }
      m.pergola(0, 0, 9.13, 3.18);
      break;
    case "restaurant":
      for (const x of [-3.24, 0, 3.24]) {
        m.tea(x, 0, 1.25);
        for (let j = 0; j < 4; j++) {
          const a = j * quarter;
          m.divan(x - Math.sin(a) * 1.21, -Math.cos(a) * 1.21, a, clay, 1.05);
        }
      }
      m.umbrella(-1.62, -0.41, 1.24);
      m.umbrella(1.62, -0.41, 1.24);
  }
}

export function makeFloor(
  rooms: RoomData[],
  level: string,
  services: readonly Service[],
) {
  const scene = new THREE.Scene();
  const model = new THREE.Group();
  scene.add(model);
  const targets = new Map<string, THREE.Vector3>();
  const m = new Furnishings();
  const onLevel = rooms.filter((room) => room.zone === level);
  const slots = layout(onLevel, level);
  const areas = services.filter((s) => s.level === level);
  m.destination = "";
  const foundation =
    level === "Terrasse" ? 1.83 : level === "Patio" ? 0.24 : 1.13;
  for (const side of [-1, 1]) {
    m.box(
      side * 10.93,
      -foundation / 2 - 0.1,
      0,
      11.81,
      foundation,
      19.03,
      clay,
    );
    m.box(0, -foundation / 2 - 0.1, side * 7.57, 10.18, foundation, 3.9, clay);
    m.box(0, -0.12, side * 9.48, 33.72, 0.18, 0.27, ivory);
    m.box(side * 16.78, -0.12, 0, 0.27, 0.18, 19.04, ivory);
    // Graduated plinths reveal the height of the isolated upper levels.
    if (foundation > 1) {
      const band = -0.34 - (foundation - 0.49) / 2;
      const reveal = foundation - 0.45;
      for (const [length, offset, count, rotation] of [
        [33.8, 9.54, 15, side === 1 ? 0 : Math.PI],
        [19.2, 16.86, 9, side * quarter],
      ]) {
        m.place(
          [Math.sin(rotation) * offset, 0, Math.cos(rotation) * offset],
          rotation,
          () => {
            m.box(0, -0.28, 0, length, 0.14, 0.18, jade);
            m.box(0, -foundation + 0.09, 0, length, 0.13, 0.23, plaster);
            for (let i = 0; i < count; i++) {
              const x = ((i - (count - 1) / 2) * length) / count;
              m.box(x, band, 0, 1.16, reveal, 0.09, 0x92492f);
              m.box(x, band, 0.05, 0.9, reveal - 0.15, 0.06, cedar);
              for (const j of [-1, 0, 1])
                m.box(
                  x + j * 0.28,
                  band,
                  0.1,
                  0.054,
                  reveal - 0.12,
                  0.07,
                  taupe,
                );
            }
          },
        );
      }
    }
  }
  m.box(0, -foundation - 0.17, 0, 33.8, 0.22, 19.2, cedar);
  m.box(0, -foundation - 0.31, 0, 34.04, 0.09, 19.42, brass);
  m.box(0, -foundation - 0.46, 0, 34.14, 0.23, 19.52, 0x4d3023);

  const patio = areas.find((area) => area.id === "patio");
  courtyard(m, level, patio?.id ?? "");
  if (patio) targets.set(patio.id, new THREE.Vector3(0, 0.26, 0));
  const shops = areas.filter((area) => area.id !== "patio");
  for (const front of [false, true]) {
    const z = front ? 7.49 : -7.49;
    const service = shops[front ? 1 : 0];
    if (service) {
      m.place([0, 0, z], 0, () => department(m, service.id, front));
      targets.set(service.id, new THREE.Vector3(0, 1.08, z));
    } else {
      m.destination = "";
      m.box(0, -0.06, z, 10.1, 0.13, 3.87, travertine);
      for (const i of [-1, 1]) m.tree(i * 3.77, z, 1.74);
      m.divan(0, z + (front ? 1 : -1), front ? Math.PI : 0, jade);
      m.tea(0, z);
    }
  }
  for (const [i, room] of onLevel.entries()) {
    m.destination = room.id;
    const slot = slots.get(room.id)!;
    guestRoom(m, suiteStyle(room.id, i), slot.z < 0);
    targets.set(room.id, new THREE.Vector3(slot.x, 0.79, slot.z));
  }
  if (onLevel.length === 1) {
    // A single-room wing looks out on a garden instead of a blank plinth.
    m.destination = "";
    m.box(wingCenter, -0.04, 0, wingWidth, 0.1, depth, 0x84954a);
    for (const i of [-1, 1]) {
      m.palm(wingCenter, i * 6, 3.5, 2.5);
      m.divan(wingCenter, i * 1.8, i > 0 ? Math.PI : 0, jade);
    }
    m.tea(wingCenter, 0);
  }
  const material = m.finish(model);
  for (const mesh of model.children) {
    const slot = slots.get(mesh.userData.destination);
    if (!slot) continue;
    mesh.position.set(slot.x, 0, slot.z);
    mesh.scale.set(
      slot.width / 10,
      Math.min(1, slot.width / 8, slot.depth / 6),
      slot.depth / 8,
    );
  }
  model.updateMatrixWorld(true);
  const sun = new THREE.DirectionalLight(0xffecd2, 2.35);
  sun.position.set(-11, 22, 14);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  Object.assign(sun.shadow.camera, {
    left: -21,
    right: 21,
    top: 21,
    bottom: -21,
    near: 0.2,
    far: 60,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.032;
  sun.shadow.bias = -0.00018;
  const rim = new THREE.DirectionalLight(0xe0e8ff, 0.51);
  rim.position.set(4, 7, -10);
  scene.add(new THREE.HemisphereLight(0xfff5e3, 0x927b64, 1.77), sun, rim);
  return {
    scene,
    model,
    targets,
    cleanup() {
      for (const mesh of model.children)
        if (mesh instanceof THREE.Mesh) mesh.geometry.dispose();
      material.dispose();
      sun.shadow.dispose();
    },
  };
}

export function fitFloorCamera(
  camera: THREE.OrthographicCamera,
  aspect: number,
  angle = 0.35,
  zoom = 1,
) {
  const sin = Math.sin(angle),
    cos = Math.cos(angle);
  const elevation = 0.84;
  // Project the half-extents of the plan along the two screen axes.
  const width = 17.1 * Math.abs(cos) + 9.8 * Math.abs(sin);
  const length = 17.1 * Math.abs(sin) + 9.8 * Math.abs(cos);
  const height = length * Math.sin(elevation) + 2.88 * Math.cos(elevation);
  const half = (Math.max(height, width / aspect) * 1.038) / zoom;
  camera.left = -half * aspect;
  camera.right = half * aspect;
  camera.top = half;
  camera.bottom = -half;
  camera.near = 0.1;
  camera.far = 100;
  camera.position.set(
    48 * sin * Math.cos(elevation),
    0.72 + 48 * Math.sin(elevation),
    48 * cos * Math.cos(elevation),
  );
  camera.lookAt(0, 0.72, 0);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}
