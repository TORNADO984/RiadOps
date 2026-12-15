import * as THREE from "three";

export type Point = [number, number, number];
export type Destination = string;

// All fixed components of a storey share a single vertex-coloured mesh.
// Keep the whole storey pickable without thousands of draw calls per frame.
class Surface {
  positions: number[] = [];
  normals: number[] = [];
  colors: number[] = [];
  indices: number[] = [];

  geometry() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(this.positions, 3),
    );
    geometry.setAttribute(
      "normal",
      new THREE.Float32BufferAttribute(this.normals, 3),
    );
    geometry.setAttribute(
      "color",
      new THREE.Float32BufferAttribute(this.colors, 3),
    );
    geometry.setIndex(this.indices);
    return geometry;
  }
}

const up = new THREE.Vector3(0, 1, 0);
export class Masonry {
  private readonly surfaces = new Map<Destination, Surface>();
  private readonly templates = new Map<string, THREE.BufferGeometry>();
  private readonly tint = new THREE.Color();
  private readonly v = new THREE.Vector3();
  private readonly world = new THREE.Matrix4();
  private readonly normal = new THREE.Matrix3();
  private readonly center = new THREE.Vector3();
  private readonly size = new THREE.Vector3();
  private readonly rotation = new THREE.Quaternion();
  private readonly euler = new THREE.Euler();
  private readonly edge = new THREE.Vector3();
  private readonly end = new THREE.Vector3();
  private readonly side = new THREE.Vector3();
  private origin = new THREE.Matrix4();
  private seed = 11229;
  destination: Destination = "Patio";

  random() {
    this.seed = (Math.imul(1664525, this.seed) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }

  private surface() {
    let surface = this.surfaces.get(this.destination);
    if (!surface) {
      surface = new Surface();
      this.surfaces.set(this.destination, surface);
    }
    return surface;
  }

  place([x, y, z]: Point, yaw: number, build: () => void) {
    const previous = this.origin;
    this.origin = previous
      .clone()
      .multiply(new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z));
    build();
    this.origin = previous;
  }

  private cached(key: string, create: () => THREE.BufferGeometry) {
    let geometry = this.templates.get(key);
    if (!geometry) {
      geometry = create();
      this.templates.set(key, geometry);
    }
    return geometry;
  }

  private stamp(source: THREE.BufferGeometry, color: number) {
    const surface = this.surface();
    const offset = surface.positions.length / 3;
    const { position, normal } = source.attributes;
    const transform = this.world
      .compose(this.center, this.rotation, this.size)
      .premultiply(this.origin);
    this.normal.getNormalMatrix(transform);
    const { r, g, b } = this.tint.setHex(color);
    const v = this.v;
    for (let i = 0; i < position.count; ++i) {
      v.fromBufferAttribute(position, i).applyMatrix4(transform);
      surface.positions.push(v.x, v.y, v.z);
      v.fromBufferAttribute(normal, i).applyNormalMatrix(this.normal);
      surface.normals.push(v.x, v.y, v.z);
      surface.colors.push(r, g, b);
    }
    const index = source.index;
    const count = index?.count ?? position.count;
    for (let i = 0; i < count; ++i) {
      surface.indices.push(offset + (index ? index.getX(i) : i));
    }
  }

  box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
    pitch = 0,
    yaw = 0,
    roll = 0,
  ) {
    this.center.set(x, y, z);
    this.size.set(w, h, d);
    this.rotation.setFromEuler(this.euler.set(pitch, yaw, roll, "YXZ"));
    this.stamp(
      this.cached("cube", () => new THREE.BoxGeometry()),
      color,
    );
  }

  round(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
    detail = 0,
    pitch = 0,
    yaw = 0,
    roll = 0,
  ) {
    this.center.set(x, y, z);
    this.size.set(w, h, d);
    this.rotation.setFromEuler(this.euler.set(pitch, yaw, roll, "YXZ"));
    this.stamp(
      this.cached(
        "round" + detail,
        () => new THREE.IcosahedronGeometry(1, detail),
      ),
      color,
    );
  }

  private cylinder(top: number, sides: number) {
    return this.cached(
      "cylinder" + top + "/" + sides,
      () => new THREE.CylinderGeometry(top, 1, 1, sides),
    );
  }

  drum(
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    color: number,
    top = 1,
    sides = 12,
  ) {
    this.center.set(x, y, z);
    this.size.set(r, h, r);
    this.rotation.identity();
    this.stamp(this.cylinder(top, sides), color);
  }

  rod(
    start: Point,
    finish: Point,
    radius: number,
    color: number,
    taper = 1,
    sides = 6,
  ) {
    this.center.set(...start);
    const axis = this.edge.set(...finish).sub(this.center);
    this.center.addScaledVector(axis, 0.5);
    this.size.set(radius, axis.length(), radius);
    this.rotation.setFromUnitVectors(up, axis.normalize());
    this.stamp(this.cylinder(taper, sides), color);
  }

  face(a: Point, b: Point, c: Point, d: Point, color: number, gradient = 1) {
    const surface = this.surface();
    const offset = surface.positions.length / 3;
    const { r, g, b: blue } = this.tint.setHex(color);
    this.end.set(...a);
    const n = this.edge
      .set(...b)
      .sub(this.end)
      .cross(this.side.set(...c).sub(this.end))
      .normalize()
      .transformDirection(this.origin);
    for (const point of [a, b, c, d]) {
      const v = this.v.set(...point).applyMatrix4(this.origin);
      surface.positions.push(v.x, v.y, v.z);
      surface.normals.push(n.x, n.y, n.z);
      const shade = point === a || point === b ? 1 : gradient;
      surface.colors.push(r * shade, g * shade, blue * shade);
    }
    surface.indices.push(
      offset,
      offset + 1,
      offset + 2,
      offset + 2,
      offset + 3,
      offset,
    );
  }

  // A horseshoe opening with a shallow pointed crown. Passing a trim width
  // makes a second concentric curve for bands of carved plaster.
  arch(
    x: number,
    spring: number,
    z: number,
    half: number,
    depth: number,
    color: number,
    trim = 0,
  ) {
    const geometry = this.cached("arch" + trim, () => {
      const shape = new THREE.Shape();
      shape.moveTo(-0.91, 0);
      shape.bezierCurveTo(-1.24, 0.77, -0.61, 1.18, 0, 1.39);
      shape.bezierCurveTo(0.61, 1.18, 1.24, 0.77, 0.91, 0);
      if (trim) {
        const r = 1 + trim;
        shape.lineTo(0.91 * r, 0);
        shape.bezierCurveTo(
          1.24 * r,
          0.77 * r,
          0.61 * r,
          1.18 * r,
          0,
          1.39 * r,
        );
        shape.bezierCurveTo(
          -0.61 * r,
          1.18 * r,
          -1.24 * r,
          0.77 * r,
          -0.91 * r,
          0,
        );
      } else {
        shape.lineTo(1.18, 0);
        shape.lineTo(1.18, 1.65);
        shape.lineTo(-1.18, 1.65);
        shape.lineTo(-1.18, 0);
      }
      shape.closePath();
      return new THREE.ExtrudeGeometry(shape, {
        depth: 1,
        bevelEnabled: false,
        curveSegments: 12,
      });
    });
    this.center.set(x, spring, z);
    this.size.set(half, half, depth);
    this.rotation.identity();
    this.stamp(geometry, color);
  }

  finish(model: THREE.Group) {
    const material = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.88,
      side: THREE.DoubleSide,
    });
    material.shadowSide = THREE.DoubleSide;
    for (const [destination, surface] of this.surfaces) {
      const mesh = new THREE.Mesh(surface.geometry(), material);
      mesh.userData.destination = destination;
      mesh.castShadow = mesh.receiveShadow = true;
      model.add(mesh);
    }
    this.templates.forEach((geometry) => geometry.dispose());
    this.templates.clear();
    this.surfaces.clear();
    return material;
  }
}
