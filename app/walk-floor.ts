import * as THREE from "three";
import { eyeHeight } from "./walk-camera";

// Rasterize architectural solids once, before the scene batches them together.
// Coordinates are in metres relative to the centre of the room.
export class WalkFloor {
  readonly cell = 0.075;
  readonly columns: number;
  readonly rows: number;
  private blocked: Uint8Array;
  private elevation: Float32Array;
  constructor(
    private width: number,
    private depth: number,
  ) {
    this.columns = Math.ceil(width / this.cell);
    this.rows = Math.ceil(depth / this.cell);
    this.blocked = new Uint8Array(this.columns * this.rows);
    this.elevation = new Float32Array(this.blocked.length);
  }
  private index(x: number, z: number) {
    return (
      Math.floor((z + this.depth / 2) / this.cell) * this.columns +
      Math.floor((x + this.width / 2) / this.cell)
    );
  }
  add(box: THREE.Box3, floor: boolean) {
    const { min, max } = box;
    if (min.y > 1.86 || max.y < (floor ? 0.09 : 0.43)) return;
    if (floor && max.y > 0.5) return;
    const r = floor ? 0 : 0.115;
    const left = Math.max(
      0,
      Math.floor((min.x - r + this.width / 2) / this.cell),
    );
    const top = Math.max(
      0,
      Math.floor((min.z - r + this.depth / 2) / this.cell),
    );
    const right = Math.min(
      this.columns - 1,
      Math.floor((max.x + r + this.width / 2) / this.cell),
    );
    const bottom = Math.min(
      this.rows - 1,
      Math.floor((max.z + r + this.depth / 2) / this.cell),
    );
    for (let j = top; j <= bottom; j++)
      for (let i = left; i <= right; i++) {
        const k = j * this.columns + i;
        if (floor) this.elevation[k] = Math.max(this.elevation[k], max.y);
        else this.blocked[k] = 1;
      }
  }
  open(x: number, z: number) {
    return (
      Math.abs(x) < this.width / 2 - 0.18 &&
      Math.abs(z) < this.depth / 2 - 0.18 &&
      !this.blocked[this.index(x, z)]
    );
  }
  move(p: THREE.Vector3, dx: number, dz: number) {
    if (this.open(p.x + dx, p.z)) p.x += dx;
    if (this.open(p.x, p.z + dz)) p.z += dz;
    p.y = eyeHeight + this.elevation[this.index(p.x, p.z)];
  }
  private point(k: number) {
    return new THREE.Vector3(
      ((k % this.columns) + 0.5) * this.cell - this.width / 2,
      eyeHeight + this.elevation[k],
      (Math.floor(k / this.columns) + 0.5) * this.cell - this.depth / 2,
    );
  }
  // Breadth-first traversal, then remove redundant turns where there is line of sight.
  path(from: THREE.Vector3, to: THREE.Vector3) {
    const end = this.index(to.x, to.z),
      start = this.index(from.x, from.z);
    const prev = new Int32Array(this.blocked.length).fill(-1);
    prev[start] = start;
    const q = [start];
    for (let i = 0; i < q.length && prev[end] === -1; i++) {
      for (const next of [
        q[i] - 1,
        q[i] + 1,
        q[i] + this.columns,
        q[i] - this.columns,
      ]) {
        if (prev[next] !== -1 || this.blocked[next]) continue;
        const p = this.point(next);
        if (!this.open(p.x, p.z)) continue;
        prev[next] = q[i];
        q.push(next);
      }
    }
    if (prev[end] === -1) return [];
    const steps = [to];
    for (let k = end; k !== start; k = prev[k]) steps.push(this.point(k));
    steps.reverse();
    const path: THREE.Vector3[] = [];
    let a = from;
    for (let i = 0; i < steps.length;) {
      let j = steps.length - 1;
      for (; j > i; j--) {
        const b = steps[j],
          n = Math.ceil(a.distanceTo(b) / 0.025);
        let ok = true;
        for (let t = 1; t < n; t++) {
          if (
            !this.open(a.x + ((b.x - a.x) * t) / n, a.z + ((b.z - a.z) * t) / n)
          ) {
            ok = false;
            break;
          }
        }
        if (ok) break;
      }
      a = steps[j];
      path.push(a);
      i = j + 1;
    }
    return path;
  }
  nearest(p: THREE.Vector3) {
    const result = p.clone();
    let distance = Infinity;
    for (let k = 0; k < this.blocked.length; k++) {
      if (this.blocked[k]) continue;
      const x = ((k % this.columns) + 0.5) * this.cell - this.width / 2;
      const z =
        (Math.floor(k / this.columns) + 0.5) * this.cell - this.depth / 2;
      const d = (x - p.x) ** 2 + (z - p.z) ** 2;
      if (d < distance && this.open(x, z)) {
        distance = d;
        result.set(x, eyeHeight + this.elevation[k], z);
      }
    }
    return result;
  }
}
export function walkingControls(
  panel: HTMLElement,
  floor: WalkFloor,
  position: THREE.Vector3,
  bearing: () => number,
  draw: () => void,
  look: (target: THREE.Vector3, blend?: number) => void,
) {
  let route: THREE.Vector3[] = [];
  let destination: THREE.Vector3 | undefined;
  const held = new Set<string>();
  let frame = 0,
    last = 0,
    x = 0,
    z = 0;
  const buttons =
    panel.parentElement!.querySelectorAll<HTMLButtonElement>("[data-move]");
  function tick(time: number) {
    const dt = Math.max(
      0,
      Math.min(route.length ? 0.35 : 0.09, (time - last) / 1000),
    );
    last = time;
    if (route.length) {
      let remaining = dt * 2.4;
      while (route.length && remaining > 0) {
        const next = route[0],
          length = position.distanceTo(next);
        if (length > remaining) {
          position.lerp(next, remaining / length);
          break;
        }
        remaining -= length;
        position.copy(next);
        route.shift();
      }
      if (route.length) {
        const next = route[0];
        const focus =
          route.length === 1 && destination
            ? destination
            : next.clone().setY(position.y - 0.14);
        look(focus, 1 - Math.exp(-6 * dt));
      }
      if (!route.length && destination) {
        look(destination);
        panel.dataset.moving = "false";
      }
      draw();
      frame = route.length ? requestAnimationFrame(tick) : 0;
      return;
    }
    const along = z + Number(held.has("w")) - Number(held.has("s"));
    const side = x + Number(held.has("d")) - Number(held.has("a"));
    const dist = (1.65 * dt) / Math.max(1, Math.hypot(along, side));
    const a = bearing();
    floor.move(
      position,
      dist * (side * Math.cos(a) + along * Math.sin(a)),
      dist * (side * Math.sin(a) - along * Math.cos(a)),
    );
    draw();
    frame = held.size || x || z ? requestAnimationFrame(tick) : 0;
  }
  function start() {
    panel.dataset.moving = "false";
    route = [];
    if (!frame) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }
  function key(e: KeyboardEvent) {
    if (
      e.type === "keydown" &&
      (e.target instanceof HTMLSelectElement ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey)
    )
      return;
    const k = e.key.toLowerCase().replace("z", "w").replace("q", "a");
    if (!["w", "a", "s", "d"].includes(k)) return;
    e.preventDefault();
    if (e.type === "keydown") {
      held.add(k);
      start();
    } else held.delete(k);
  }
  function stop() {
    panel.dataset.moving = "false";
    route = [];
    held.clear();
    x = z = 0;
    cancelAnimationFrame(frame);
    frame = 0;
  }
  const controller = new AbortController(),
    opts = { signal: controller.signal };
  buttons.forEach((btn) => {
    const [sx, sz] = btn.dataset.move!.split(",").map(Number);
    btn.addEventListener(
      "pointerdown",
      (e) => {
        e.preventDefault();
        btn.setPointerCapture(e.pointerId);
        x = sx;
        z = sz;
        start();
      },
      opts,
    );
    btn.addEventListener(
      "lostpointercapture",
      () => {
        x = z = 0;
      },
      opts,
    );
    btn.addEventListener(
      "click",
      (e) => {
        if (e.detail) return;
        stop();
        const a = bearing();
        for (let i = 0; i < 6; i++)
          floor.move(
            position,
            0.05 * (sx * Math.cos(a) + sz * Math.sin(a)),
            0.05 * (sx * Math.sin(a) - sz * Math.cos(a)),
          );
        draw();
      },
      opts,
    );
  });
  window.addEventListener("keydown", key, opts);
  window.addEventListener("keyup", key, opts);
  window.addEventListener("blur", stop, opts);
  document.addEventListener("visibilitychange", stop, opts);
  return {
    go(to: THREE.Vector3, target: THREE.Vector3) {
      stop();
      route = floor.path(position, to);
      if (
        !route.length ||
        matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        route = [];
        position.copy(to);
        look(target);
        return;
      }
      panel.dataset.moving = "true";
      destination = target;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    },
    stop,
    cancelRoute() {
      if (route.length) stop();
    },
    dispose() {
      stop();
      controller.abort();
    },
  };
}
