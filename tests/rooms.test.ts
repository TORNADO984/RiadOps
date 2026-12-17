import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { exitBearing, photoGeometry } from "../app/photo-space";
import * as THREE from "three";
import { designs, designFor } from "../lib/nour";
import { makeRoom, outdoorName, roomParts } from "../app/room-scene";
import { plans } from "../app/room-architecture-plans";
import { fitRoomCamera, homeView } from "../app/room-stage-renderer";

test("all photo walks have a complete depth surface and a route back", () => {
  const space = photoGeometry();
  try {
    for (let room = 101; room <= 112; room++) {
      for (const suffix of ["", "-night", "-1", "-2", "-3", "-4"]) {
        const grid = readFileSync(`public/nour/depth/${room}${suffix}.bin`);
        assert.equal(grid.length, 192 * 96);
        const detail = suffix !== "" && suffix !== "-night";
        if (detail)
          assert.ok(
            Number.isFinite(exitBearing(room, Number(suffix.slice(1)))),
          );
        space.update(grid, detail);
        // The rear seam must stay closed even after camera translation.
        assert.equal(space.distance(0, 0.5), space.distance(1, 0.5));
        assert.ok(space.mesh.boundingSphere!.radius > 1);
        assert.ok(space.mesh.boundingSphere!.radius < 10);
      }
    }
  } finally {
    space.mesh.dispose();
  }
});

test("the Riad Nour gallery and dimensions follow all twelve floor plans", () => {
  assert.equal(designs.length, 12);
  assert.equal(plans.length, designs.length);
  const gallery = new Set<string>();
  designs.forEach((design, index) => {
    const { width, depth } = plans[index];
    assert.equal(designFor("nour-" + (101 + index)), design);
    assert.equal(design.area, Math.round(width * depth), design.name);
    for (const image of [design.room, design.bath]) {
      assert.ok(existsSync("public/images/" + image + ".webp"), image);
      gallery.add(image);
    }
  });
  assert.equal(gallery.size, 24);
  assert.equal(designFor("guest-111"), undefined);
  assert.equal(outdoorName("nour-103", false), "Jardin");
  assert.equal(outdoorName("nour-111", false), "Piscine");
  assert.equal(outdoorName("nour-112", false), "Terrasse");
});

test("each room has a different bed, bath and salon arrangement and nine reachable targets", () => {
  const layouts = new Set<string>();
  for (let i = 101; i <= 112; i++) {
    const room = makeRoom("nour-" + i);
    try {
      const bounds = new THREE.Box3().setFromObject(room.model);
      const position = (p: THREE.Vector3) =>
        bounds.getParameter(p, new THREE.Vector3());
      const { bed, bath, furniture } = room.targets;
      layouts.add(
        [bed, bath, furniture]
          .flatMap((p) => {
            const { x, z } = position(p);
            return [Math.round(x * 10), Math.round(z * 10)];
          })
          .join(","),
      );
      assert.equal(room.parts.size, 9);
      const camera = new THREE.OrthographicCamera(-8, 8, 5, -5, 0.1, 60);
      for (const [width, height] of [
        [312, 240],
        [900, 440],
      ]) {
        fitRoomCamera(camera, width, height, homeView, bounds);
        for (const { id } of roomParts) {
          assert.ok(room.parts.get(id)?.children.length, "Empty part " + id);
          const { x, y, z } = room.targets[id].clone().project(camera);
          assert.ok(
            Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) <= 1,
            i + " " + id,
          );
        }
      }
    } finally {
      room.cleanup();
    }
  }
  assert.equal(layouts.size, 12);
});

test("all four room destinations connect on walkable surfaces", async () => {
  const { viewpoint } = await import("../app/walk-camera");
  for (let n = 101; n <= 112; n++) {
    const id = "nour-" + n;
    const room = makeRoom(id, true);
    try {
      const floor = room.walkFloor!;
      const points = Array.from({ length: 4 }, (_, i) =>
        floor.nearest(viewpoint(id, room, i).eye),
      );
      for (const from of points)
        for (const to of points) {
          if (from === to) continue;
          const path = floor.path(from, to);
          assert.ok(path.length > 0, id + " has a disconnected room");
          let a = from;
          for (const b of path) {
            const steps = Math.ceil(a.distanceTo(b) / 0.025);
            for (let j = 1; j <= steps; j++) {
              const p = a.clone().lerp(b, j / steps);
              assert.ok(floor.open(p.x, p.z), id + " path crosses an obstacle");
            }
            a = b;
          }
          assert.ok(a.distanceTo(to) < 0.001);
        }
    } finally {
      room.cleanup();
    }
  }
});
