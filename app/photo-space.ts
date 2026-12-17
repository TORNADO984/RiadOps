import * as THREE from "three";

const tau = 2 * Math.PI;
const width = 192,
  height = 96;

// Percentage of the source image at the doorway back into each room, in
// bedroom, bath, lounge and outdoor views. Align arrows with the actual photos.
const exits = [
  [28, 58, 8, 91],
  [49, 6, 76, 15],
  [47, 21, 27, 70],
  [73, 54, 49, 54],
  [81, 26, 83, 9],
  [26, 70, 26, 14],
  [17, 50, 11, 9],
  [91, 29, 14, 77],
  [27, 31, 64, 50],
  [11, 72, 84, 50],
  [57, 61, 14, 77],
  [95, 11, 90, 51],
];

export function exitBearing(room: number, station: number) {
  // Invert the perspective adjustment in panorama-material.ts.
  const x = exits[room - 101][station - 1] / 100;
  let u = x;
  for (let i = 0; i < 10; i++) u = x + 0.076 * Math.sin(tau * u);
  return (u - 0.5) * tau;
}

export function photoGeometry() {
  const mesh = new THREE.SphereGeometry(1, width, height);
  mesh.scale(-1, 1, 1);
  mesh.rotateY(-Math.PI / 2);
  const points = mesh.getAttribute("position");
  const uv = mesh.getAttribute("uv");
  const original = points.clone();
  const ray = new THREE.Vector3();
  let grid: Uint8Array | undefined;
  let detail = false;
  // Estimate distance along a ray. A common plane near each pole keeps the
  // ceiling and floor stable under translation. Depth is relative, not surveyed.
  function distance(u: number, v: number) {
    const elevation = (v - 0.5) * Math.PI;
    if (detail) {
      u -= 0.076 * Math.sin(tau * u);
      v -= 0.062 * Math.sin(tau * v);
    }
    const x = Math.round(u * width);
    const y = Math.max(0, Math.min(height - 1, Math.round((1 - v) * height)));
    const sample = (col: number) => grid![y * width + ((col + width) % width)];
    const near = grid
      ? (sample(x - 1) + 2 * sample(x) + sample(x + 1)) / 1020
      : 0.36;
    const vertical = Math.abs(Math.sin(elevation));
    const plane = (elevation < 0 ? 1.7 : 2.1) / Math.max(0.1, vertical);
    const radius = 1 / (0.164 + near * 0.34);
    const blend = THREE.MathUtils.smoothstep(vertical, 0.62, 0.98);
    return THREE.MathUtils.lerp(Math.min(radius, plane), plane, blend);
  }
  function update(data: Uint8Array | undefined, close: boolean) {
    grid = data?.length === width * height ? data : undefined;
    detail = close;
    for (let i = 0; i < points.count; i++) {
      ray
        .fromBufferAttribute(original, i)
        .multiplyScalar(distance(uv.getX(i), uv.getY(i)));
      points.setXYZ(i, ray.x, ray.y, ray.z);
    }
    points.needsUpdate = true;
    mesh.computeBoundingSphere();
  }
  return { mesh, update, distance };
}

// Walk in the camera's horizontal plane. Crossing a doorway hands control to
// the next panorama. A short key press or tap still produces a complete step.
export function photoControls(
  panel: HTMLElement,
  step: (side: number, forward: number) => void,
) {
  const controller = new AbortController();
  const options = { signal: controller.signal };
  const pressed = new Map<string, [number, number]>();
  let frame = 0,
    last = 0;
  let glideX = 0,
    glideZ = 0;
  function stop() {
    pressed.clear();
    cancelAnimationFrame(frame);
    frame = glideX = glideZ = 0;
    panel.dataset.moving = "false";
  }
  function tick(time: number) {
    frame = 0;
    const dt = Math.min(0.1, Math.max(0, (time - last) / 1000));
    last = time;
    let x = 0,
      z = 0;
    for (const [a, b] of pressed.values()) {
      x += a;
      z += b;
    }
    const amount = (dt * 0.88) / Math.max(1, Math.hypot(x, z));
    const easing = 1 - Math.exp(-13 * dt);
    const sx = glideX * easing,
      sz = glideZ * easing;
    glideX -= sx;
    glideZ -= sz;
    step(x * amount + sx, z * amount + sz);
    if (pressed.size || Math.hypot(glideX, glideZ) > 0.002)
      frame = requestAnimationFrame(tick);
    else stop();
  }
  function walk(x: number, z: number, amount = 0.17) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches)
      step(x * amount, z * amount);
    else {
      glideX += x * amount;
      glideZ += z * amount;
    }
    if (!frame && (pressed.size || glideX || glideZ)) {
      last = performance.now();
      panel.dataset.moving = "true";
      frame = requestAnimationFrame(tick);
    }
  }
  const keys: Record<string, [number, number]> = {
    w: [0, 1],
    z: [0, 1],
    s: [0, -1],
    a: [-1, 0],
    q: [-1, 0],
    d: [1, 0],
  };
  window.addEventListener(
    "keydown",
    (e) => {
      const key = e.key.toLowerCase();
      if (
        !Object.hasOwn(keys, key) ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        e.target instanceof HTMLSelectElement
      )
        return;
      e.preventDefault();
      if (e.repeat || pressed.has(key)) return;
      pressed.set(key, keys[key]);
      walk(...keys[key]);
    },
    options,
  );
  window.addEventListener(
    "keyup",
    (e) => pressed.delete(e.key.toLowerCase()),
    options,
  );
  const buttons =
    panel.parentElement!.querySelectorAll<HTMLButtonElement>("[data-move]");
  buttons.forEach((btn) => {
    const [x, z] = btn.dataset.move!.split(",").map(Number);
    btn.addEventListener(
      "pointerdown",
      (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        btn.setPointerCapture(e.pointerId);
        pressed.set(String(e.pointerId), [x, z]);
        walk(x, z);
      },
      options,
    );
    btn.addEventListener(
      "lostpointercapture",
      (e) => pressed.delete(String(e.pointerId)),
      options,
    );
    btn.addEventListener(
      "click",
      (e) => {
        if (!e.detail) walk(x, z);
      },
      options,
    );
  });
  window.addEventListener("blur", stop, options);
  document.addEventListener("visibilitychange", stop, options);
  return {
    stop,
    walk,
    dispose() {
      stop();
      controller.abort();
    },
  };
}
