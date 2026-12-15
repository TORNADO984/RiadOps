import * as THREE from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import { Interior } from "./room-architecture-interior";
import { brass, porcelain, side } from "./room-architecture";
import type { Suite } from "./room-architecture-suite";
import type { RoomPart } from "./room-scene";

// A second ring of architecture is visible from inside through the two
// open sides of the cutaway. It stays out of the floor plan and hit tests.
export function makeSurroundings(suite: Suite) {
  const group = new THREE.Group();
  const courtyard = new Interior(0, 0, suite.theme);
  const w = suite.width + 10;
  const d = suite.depth + 10;
  const part = "walls";
  const { tile, cedar, floor } = suite.theme;
  courtyard.box(part, 0, -0.48, 0, w, 0.16, d, floor);
  for (let row = -Math.floor(d / 2); row <= d / 2; row++)
    courtyard.box(part, 0, -0.396, row, w, 0.01, 0.019, 0xb79270);
  for (let col = -Math.floor(w / 2); col <= w / 2; col++)
    courtyard.box(part, col, -0.396, 0, 0.019, 0.01, d, 0xb79270);

  function arcade(length: number) {
    const count = Math.round(length / 3.1);
    const bay = length / count;
    courtyard.box(part, 0, 2.25, 0, length, 5.4, 0.25, 0xd6906f);
    courtyard.box(part, 0, 4.92, 0.14, length, 0.16, 0.48, tile);
    courtyard.box(part, 0, 4.73, 0.14, length, 0.11, 0.33, porcelain);
    for (let i = 0; i < count; i++) {
      const x = -length / 2 + (i + 0.5) * bay;
      courtyard.arch(part, x, -0.4, 0.13, bay * 0.86, 4.35, 0.11, porcelain);
      courtyard.arch(part, x, -0.4, 0.25, bay * 0.775, 4.19, 0.03, cedar);
      courtyard.arch(part, x, -0.4, 0.29, bay * 0.63, 3.85, 0.03, 0x385451);
      courtyard.box(part, x, 1.07, 0.33, 0.06, 2.94, 0.06, brass);
      courtyard.box(part, x, 1.68, 0.33, bay * 0.6, 0.065, 0.06, brass);
      courtyard.lamp(part, x - bay / 2, 1.72, 0.35, 0.16);
      if (i % 2 === 1)
        courtyard.planter(part, x - bay / 2, 1.24, 1.46, true, -0.4);
    }
    // Border the guest terrace with a tiled parapet and a brass rail.
    courtyard.box(part, 0, -0.04, 4.57, length, 0.72, 0.19, tile);
    courtyard.box(part, 0, 0.34, 4.57, length, 0.09, 0.24, porcelain);
    courtyard.box(part, 0, 0.855, 4.57, length, 0.065, 0.07, brass);
    for (let i = 0; i < length / 0.29; i++)
      courtyard.box(
        part,
        -length / 2 + i * 0.29,
        0.59,
        4.57,
        0.035,
        0.5,
        0.035,
        brass,
      );
  }
  courtyard.at(0, 0, -d / 2, 0, () => arcade(w));
  courtyard.at(0, 0, d / 2, Math.PI, () => arcade(w));
  courtyard.at(-w / 2, 0, 0, side, () => arcade(d));
  courtyard.at(w / 2, 0, 0, -side, () => arcade(d));
  const cleanup = courtyard.finish(new Map([[part, group]]));
  // Keep the original sunlight on the room when switching cameras.
  for (const mesh of group.children) mesh.castShadow = false;
  return { group, cleanup };
}

export function makeLookingGlass(
  suite: Suite,
  parts: Map<RoomPart, THREE.Group>,
) {
  const glass = parts
    .get("mirror")
    ?.children.find(
      (obj): obj is THREE.Mesh =>
        obj instanceof THREE.Mesh && obj.userData.finish === "glass",
    );
  if (!glass) return;
  // The room batch contains the exact round, octagonal or arched surface
  // in world coordinates. Reflector expects a local plane facing +Z.
  const p = suite.targets.mirror;
  const geometry = glass.geometry
    .clone()
    .translate(-p.x, -p.y, -p.z)
    .rotateY(-suite.mirrorYaw)
    .translate(0, 0, 0.021);
  const mirror = new Reflector(geometry, {
    color: 0xbac5c8,
    textureWidth: 768,
    textureHeight: 512,
    multisample: 0,
  });
  mirror.position.copy(p);
  mirror.rotation.y = suite.mirrorYaw;
  return mirror;
}
