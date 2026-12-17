import type { WalkFloor } from "./walk-floor";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { RoomPart } from "./room-scene";

export const brass = 0xba843c;
export const porcelain = 0xfff5dc;
export const water = 0x4ab7b1;
export const glow = 0xffca65;
export const mirrorGlass = 0xb8d8d6;
export const side = Math.PI / 2;

type V = [number, number, number];
type Finish = "matte" | "metal" | "glass" | "lamp";

class Batch {
  readonly points: number[] = [];
  readonly normals: number[] = [];
  readonly colors: number[] = [];
  readonly indices: number[] = [];

  build() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(this.points, 3),
    );
    geo.setAttribute(
      "normal",
      new THREE.Float32BufferAttribute(this.normals, 3),
    );
    geo.setAttribute("color", new THREE.Float32BufferAttribute(this.colors, 3));
    geo.setIndex(this.indices);
    geo.computeBoundingSphere();
    return geo;
  }
}

// Stamp primitives into world-space batches. Each interactive part uses at most
// one draw call per finish, including all its small tiles and carved details.
export class Studio {
  walkFloor?: WalkFloor;
  readonly targets = {} as Record<RoomPart, THREE.Vector3>;
  readonly viewAngles: Partial<Record<RoomPart, number>> = {};
  private origin: THREE.Matrix4;
  private direction = 0;
  private readonly source = new Map<string, THREE.BufferGeometry>();
  private readonly batches = new Map<RoomPart, Map<Finish, Batch>>();
  private readonly position = new THREE.Vector3();
  private readonly scale = new THREE.Vector3();
  private readonly tint = new THREE.Color();
  private readonly vertex = new THREE.Vector3();
  private readonly rotation = new THREE.Quaternion();
  private readonly euler = new THREE.Euler();
  private readonly transform = new THREE.Matrix4();
  private readonly normal = new THREE.Matrix3();
  private readonly up = new THREE.Vector3(0, 1, 0);
  private seed = 745003;

  constructor(
    readonly width: number,
    readonly depth: number,
  ) {
    this.origin = new THREE.Matrix4().makeTranslation(
      -width / 2,
      0,
      -depth / 2,
    );
  }

  random() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }

  at(x: number, y: number, z: number, angle: number, draw: () => void) {
    const from = this.origin;
    this.origin = from
      .clone()
      .multiply(new THREE.Matrix4().makeRotationY(angle).setPosition(x, y, z));
    this.direction += angle;
    draw();
    this.origin = from;
    this.direction -= angle;
  }

  mark(id: RoomPart, x: number, y: number, z: number, angle = 0.16) {
    this.targets[id] = new THREE.Vector3(x, y, z).applyMatrix4(this.origin);
    this.viewAngles[id] = this.direction + angle;
  }

  private template(key: string, make: () => THREE.BufferGeometry) {
    let geo = this.source.get(key);
    if (!geo) {
      geo = make();
      this.source.set(key, geo);
    }
    return geo;
  }

  private stamp(part: RoomPart, geo: THREE.BufferGeometry, color: number) {
    const finish: Finish =
      color === brass
        ? "metal"
        : color === glow
          ? "lamp"
          : color === water || color === mirrorGlass
            ? "glass"
            : "matte";
    let surfaces = this.batches.get(part);
    if (!surfaces) this.batches.set(part, (surfaces = new Map()));
    let batch = surfaces.get(finish);
    if (!batch) surfaces.set(finish, (batch = new Batch()));
    const offset = batch.points.length / 3;
    const { position, normal } = geo.attributes;
    const world = this.transform
      .compose(this.position, this.rotation, this.scale)
      .premultiply(this.origin);
    if (
      this.walkFloor &&
      (geo.type === "BoxGeometry" ||
        geo instanceof RoundedBoxGeometry ||
        geo.type === "CylinderGeometry")
    ) {
      if (!geo.boundingBox) geo.computeBoundingBox();
      this.walkFloor.add(
        geo.boundingBox!.clone().applyMatrix4(world),
        part === "floor",
      );
    }
    this.normal.getNormalMatrix(world);
    const c = this.tint.setHex(color);
    const v = this.vertex;
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i).applyMatrix4(world);
      batch.points.push(v.x, v.y, v.z);
      const under = v.y;
      v.fromBufferAttribute(normal, i).applyNormalMatrix(this.normal);
      batch.normals.push(v.x, v.y, v.z);
      const ao =
        v.y < 0.72 ? 0.67 + 0.33 * Math.min(1, Math.max(0, under) * 2) : 1;
      batch.colors.push(c.r * ao, c.g * ao, c.b * ao);
    }
    const indices = geo.index;
    const count = indices?.count ?? position.count;
    for (let i = 0; i < count; i++)
      batch.indices.push(offset + (indices ? indices.getX(i) : i));
  }

  box(
    id: RoomPart,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
    radius = 0,
    yaw = 0,
    pitch = 0,
    roll = 0,
  ) {
    const shape = radius
      ? this.template(
          [w, h, d, radius].join("/"),
          () => new RoundedBoxGeometry(w, h, d, 1, radius),
        )
      : this.template("cube", () => new THREE.BoxGeometry());
    this.position.set(x, y, z);
    this.rotation.setFromEuler(this.euler.set(pitch, yaw, roll, "YXZ"));
    if (radius) this.scale.setScalar(1);
    else this.scale.set(w, h, d);
    this.stamp(id, shape, color);
  }

  orb(
    id: RoomPart,
    x: number,
    y: number,
    z: number,
    a: number,
    b: number,
    c: number,
    color: number,
    yaw = 0,
    tilt = 0,
  ) {
    this.position.set(x, y, z);
    this.scale.set(a, b, c);
    this.rotation.setFromEuler(this.euler.set(tilt, yaw, 0, "YXZ"));
    this.stamp(
      id,
      this.template("orb", () => new THREE.SphereGeometry(1, 8, 5)),
      color,
    );
  }

  disk(
    id: RoomPart,
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    color: number,
    sides = 16,
    topRatio = 1,
    upright = false,
  ) {
    this.position.set(x, y, z);
    this.scale.set(r, h, r);
    this.rotation.setFromEuler(this.euler.set(upright ? side : 0, 0, 0));
    const shape = this.template(
      "disk/" + sides + "/" + topRatio,
      () => new THREE.CylinderGeometry(topRatio, 1, 1, sides),
    );
    this.stamp(id, shape, color);
  }

  rod(id: RoomPart, a: V, b: V, r: number, color: number) {
    this.position.set(...a);
    const axis = this.vertex.set(...b).sub(this.position);
    this.position.addScaledVector(axis, 0.5);
    this.scale.set(r, axis.length(), r);
    this.rotation.setFromUnitVectors(this.up, axis.normalize());
    this.stamp(
      id,
      this.template("rod", () => new THREE.CylinderGeometry(1, 1, 1, 6)),
      color,
    );
  }

  vessel(
    id: RoomPart,
    x: number,
    y: number,
    z: number,
    profile: [number, number][],
    color: number,
    stretch = 1,
    sides = 16,
  ) {
    this.position.set(x, y, z);
    this.scale.set(stretch, 1, 1);
    this.rotation.identity();
    const geo = this.template(
      "lathe/" + sides + "/" + profile.join("/"),
      () =>
        new THREE.LatheGeometry(
          profile.map(([r, h]) => new THREE.Vector2(r, h)),
          sides,
        ),
    );
    this.stamp(id, geo, color);
  }

  // A pointed arch with an inset horseshoe curve, open when a trim is supplied.
  arch(
    id: RoomPart,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    depth: number,
    color: number,
    trim = 0,
  ) {
    const shape = this.template("arch/" + [w, h, trim].join("/"), () => {
      const outline = (path: THREE.Path, inset: number) => {
        const r = w / 2 - inset;
        const top = h - inset;
        const spring = top - Math.min(1.18 * r, (h - 2 * inset) * 0.52);
        const crown = top - spring;
        path.moveTo(-0.91 * r, inset);
        path.lineTo(-0.91 * r, spring);
        path.bezierCurveTo(
          -1.25 * r,
          spring + crown * 0.61,
          -0.55 * r,
          top - crown * 0.15,
          0,
          top,
        );
        path.bezierCurveTo(
          0.55 * r,
          top - crown * 0.15,
          1.25 * r,
          spring + crown * 0.61,
          0.91 * r,
          spring,
        );
        path.lineTo(0.91 * r, inset);
        path.closePath();
      };
      const outer = new THREE.Shape();
      outline(outer, 0);
      if (trim) {
        const inner = new THREE.Path();
        outline(inner, trim);
        outer.holes.push(inner);
      }
      return new THREE.ExtrudeGeometry(outer, {
        depth: 1,
        bevelEnabled: false,
        curveSegments: 9,
      });
    });
    this.position.set(x, y, z);
    this.rotation.identity();
    this.scale.set(1, 1, depth);
    this.stamp(id, shape, color);
  }

  finish(parts: Map<RoomPart, THREE.Group>) {
    const materials = {
      matte: new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.93,
      }),
      metal: new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.39,
        metalness: 0.38,
      }),
      glass: new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.18,
      }),
      lamp: new THREE.MeshStandardMaterial({
        vertexColors: true,
        emissive: 0xffb844,
        emissiveIntensity: 0.65,
      }),
    };
    const geometries: THREE.BufferGeometry[] = [];
    for (const [part, surfaces] of this.batches) {
      for (const [finish, batch] of surfaces) {
        const geometry = batch.build();
        geometries.push(geometry);
        const mesh = new THREE.Mesh(geometry, materials[finish]);
        mesh.userData.finish = finish;
        mesh.castShadow = mesh.receiveShadow = true;
        parts.get(part)!.add(mesh);
      }
    }
    this.source.forEach((geometry) => geometry.dispose());
    this.source.clear();
    this.batches.clear();
    return () => {
      geometries.forEach((item) => item.dispose());
      Object.values(materials).forEach((item) => item.dispose());
    };
  }
}
