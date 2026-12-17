import { panoramaMaterial } from "./panorama-material";
import { photoGeometry, photoControls, exitBearing } from "./photo-space";
import * as THREE from "three";
import { isNight, onLight } from "./daylight";
import { courtyardPhotos, tourImage } from "@/lib/visit";

// Horizontal centres of the bed, bath, salon and outdoor focal points.
const framing = [
  [38, 34, 53, 46],
  [36, 43, 50, 65],
  [64, 47, 50, 50],
  [42, 40, 49, 53],
  [49, 50, 41, 46],
  [72, 94, 50, 58],
  [51, 35, 57, 50],
  [62, 46, 48, 43],
  [49, 49, 38, 52],
  [49, 53, 52, 47],
  [66, 43, 48, 58],
  [48, 36, 43, 39],
];
const anchors: Record<string, number[][]> = {
  "": [
    [50, 61],
    [16, 46],
    [50, 33],
    [80, 38],
  ],
  "101": [
    [51, 68],
    [79, 54],
    [22, 58],
    [50, 47],
  ],
  "102": [
    [49, 67],
    [76, 54],
    [21, 60],
    [10, 48],
  ],
  "103": [
    [50, 68],
    [75, 56],
    [18, 61],
    [90, 51],
  ],
  "104": [
    [51, 67],
    [79, 53],
    [18, 63],
    [30, 48],
  ],
  "105": [
    [49, 63],
    [76, 57],
    [19, 65],
    [16, 43],
  ],
  "106": [
    [50, 67],
    [71, 54],
    [14, 63],
    [97, 47],
  ],
  "107": [
    [49, 61],
    [74, 55],
    [8, 58],
    [2, 48],
  ],
  "108": [
    [52, 62],
    [77, 57],
    [19, 55],
    [49, 47],
  ],
  "109": [
    [60, 61],
    [89, 53],
    [12, 58],
    [2, 49],
  ],
  "110": [
    [51, 61],
    [76, 52],
    [23, 60],
    [49, 46],
  ],
  "112": [
    [52, 73],
    [76, 53],
    [21, 60],
    [54, 53],
  ],
  "111": [
    [49, 69],
    [74, 55],
    [6, 60],
    [50, 50],
  ],
};
function destinations(id: string, station: number) {
  if (station)
    return id
      ? [{ stop: 0, az: exitBearing(Number(id.slice(5)), station), el: -0.08 }]
      : [];
  return anchors[id.slice(5)].map(([u, v], i) => ({
    stop: i + 1,
    az: (u / 100 - 0.5) * Math.PI * 2,
    el:
      (0.5 - (i === 0 && id !== "nour-112" ? Math.min(61, v) : v) / 100) *
      Math.PI,
  }));
}
function placePoints(
  panel: HTMLElement,
  id: string,
  camera: THREE.Camera,
  enabled: boolean,
  station: number,
  distance: (u: number, v: number) => number,
) {
  const positions = destinations(id, station);
  const buttons = panel.parentElement?.querySelectorAll<HTMLButtonElement>(
    ".visit-targets button",
  );
  buttons?.forEach((button) => {
    const point = positions.find(
      (p) => p.stop === Number(button.dataset.point),
    );
    if (!enabled || !point) {
      button.hidden = true;
      return;
    }
    const { az, el } = point;
    const v = new THREE.Vector3(
      Math.sin(az) * Math.cos(el),
      Math.sin(el),
      -Math.cos(az) * Math.cos(el),
    )
      .multiplyScalar(distance(0.5 + az / (2 * Math.PI), 0.5 + el / Math.PI))
      .project(camera);
    button.hidden =
      v.z > 1 || v.z < 0 || Math.abs(v.x) > 0.84 || v.y < -0.69 || v.y > 0.7;
    button.style.left = (v.x + 1) * 50 + "%";
    button.style.top = (1 - v.y) * 50 + "%";
  });
}

// Every room station wraps around the viewer. Courtyard details are flat photos.
export function photoVisit(
  panel: HTMLElement,
  id: string,
  compass: SVGSVGElement | null,
  failed: () => void,
  onStop: (index: number) => void,
) {
  const urls = id
    ? [
        tourImage(id, "sphere")!,
        ...[1, 2, 3, 4].map(
          (i) => "/nour/spaces/" + id.slice(5) + "-" + i + ".webp",
        ),
      ]
    : courtyardPhotos;
  let yaw = 0,
    pitch = 0,
    zoom = 1,
    station = 0,
    request = 0,
    disposed = false;
  const canvas = document.createElement("canvas");
  const fallback = document.createElement("canvas");
  const ctx = fallback.getContext("2d")!;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera();
  const space = photoGeometry();
  const geometry = space.mesh;
  const position = new THREE.Vector3();
  const depthCache = new Map<string, Uint8Array>();
  const pending = new Set<string>();
  const controller = new AbortController();
  let activeDepth: Uint8Array | undefined;
  let fade: HTMLCanvasElement | undefined;
  let approachFrame = 0;
  function loadDepth(i: number) {
    if (!id || !renderer) return;
    const src = urlFor(i);
    if (depthCache.has(src) || pending.has(src)) return;
    pending.add(src);
    const key = id.slice(5) + (i ? "-" + i : isNight() ? "-night" : "");
    fetch("/nour/depth/" + key + ".bin", { signal: controller.signal })
      .then((r) => (r.ok ? r.arrayBuffer() : undefined))
      .then((buffer) => {
        if (!disposed && buffer?.byteLength === 192 * 96) {
          depthCache.set(src, new Uint8Array(buffer));
          if (urlFor(station) === src) draw();
        }
      })
      .catch(() => {
        /* The undistorted panorama remains usable offline. */
      })
      .finally(() => pending.delete(src));
  }
  const material = panoramaMaterial();
  scene.add(new THREE.Mesh(geometry, material));
  let renderer: THREE.WebGLRenderer | undefined;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: false,
      antialias: false,
    });
    renderer.setPixelRatio(Math.min(1.6, devicePixelRatio));
  } catch {
    /* Cylindrical canvas fallback below. */
  }
  const clamp = THREE.MathUtils.clamp;
  const photos = new Map<number, HTMLImageElement>();
  let texture: THREE.Texture | undefined;
  const redraw = () => {
    request = 0;
    const w = panel.clientWidth,
      h = panel.clientHeight;
    if (!w || !h || disposed) return;
    const img = photos.get(station);
    if (!img?.naturalWidth || !img.complete) return;
    const sphere = station === 0 || !!id;
    const degrees = ((Math.round((yaw * 180) / Math.PI) % 360) + 360) % 360;
    panel.dataset.bearing = String(degrees);
    panel.dataset.station = String(station);
    if (id)
      panel.dataset.position = position
        .toArray()
        .map((n) => n.toFixed(3))
        .join(",");
    panel.dataset.nightSource = String(img.src.includes("/nour/night/"));
    if (compass) compass.style.transform = "rotate(" + -degrees + "deg)";
    panel.dataset.shaded = String(sphere && !!renderer);
    if (sphere && renderer) {
      const depth = depthCache.get(urlFor(station));
      if (
        texture?.image !== img &&
        texture &&
        panel.firstChild === canvas &&
        panel.dataset.loaded !== String(station) &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        // Keep the outgoing view until the new photograph is ready.
        fade?.remove();
        const old = document.createElement("canvas");
        old.width = canvas.width;
        old.height = canvas.height;
        renderer.render(scene, camera);
        old.getContext("2d")?.drawImage(canvas, 0, 0);
        old.style.pointerEvents = "none";
        panel.appendChild(old);
        fade = old;
        const transition = old.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: 390,
          easing: "ease-out",
        });
        transition.onfinish = () => {
          old.remove();
          if (fade === old) fade = undefined;
        };
      }
      if (id && (texture?.image !== img || activeDepth !== depth)) {
        activeDepth = depth;
        space.update(depth, !!station);
        panel.dataset.depth = depth ? "estimated" : "base";
      }
      camera.position.copy(position);
      material.uniforms.night.value =
        isNight() && !img.src.includes("/nour/night/");
      material.uniforms.outdoor.value = !id || station === 4;
      material.uniforms.detail.value = !!station;
      if (texture?.image !== img) {
        texture?.dispose();
        texture = new THREE.Texture(img);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.wrapS = THREE.RepeatWrapping;
        texture.needsUpdate = true;
        material.uniforms.photo.value = texture;
      }
      camera.aspect = w / h;
      const bath = id && station === 2;
      camera.fov = clamp(
        THREE.MathUtils.radToDeg(
          2 * Math.atan((bath ? 1.52 : 1.12) / camera.aspect),
        ),
        48,
        bath ? 98 : 85,
      );
      camera.zoom = zoom;
      camera.rotation.set(pitch, -yaw, 0, "YXZ");
      camera.updateProjectionMatrix();
      if (
        canvas.width !== Math.floor(w * renderer.getPixelRatio()) ||
        canvas.height !== Math.floor(h * renderer.getPixelRatio())
      )
        renderer.setSize(w, h, false);
      renderer.render(scene, camera);
    } else {
      const dpr = Math.min(devicePixelRatio, 1.6);
      if (
        fallback.width !== Math.round(w * dpr) ||
        fallback.height !== Math.round(h * dpr)
      ) {
        fallback.width = Math.round(w * dpr);
        fallback.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Preserve directional movement in browsers without WebGL.
      const forward = position.x * Math.sin(yaw) - position.z * Math.cos(yaw);
      const side = position.x * Math.cos(yaw) + position.z * Math.sin(yaw);
      const scale =
        Math.max(w / img.width, h / img.height) *
        zoom *
        (sphere ? 2.4 : 1) *
        (1 + forward * 0.21);
      const width = img.width * scale,
        height = img.height * scale;
      const y = clamp(
        (h - height) / 2 + (pitch * height) / Math.PI,
        h - height,
        0,
      );
      const x = (w - width) / 2 - ((yaw + side * 0.28) * width) / (Math.PI * 2);
      if (sphere) {
        const left = (((x % width) + width) % width) - width;
        ctx.drawImage(img, left, y, width, height);
        ctx.drawImage(img, left + width, y, width, height);
      } else {
        const left = clamp(x, w - width, 0);
        yaw = (((w - width) / 2 - left) * 2 * Math.PI) / width;
        pitch = ((y - (h - height) / 2) * Math.PI) / height;
        ctx.drawImage(img, left, y, width, height);
      }
    }
    placePoints(
      panel,
      id,
      camera,
      sphere && !!renderer,
      station,
      space.distance,
    );
    const active = sphere && renderer ? canvas : fallback;
    if (panel.firstChild !== active) panel.replaceChildren(active);
    if (panel.dataset.loaded !== String(station)) {
      panel.dataset.loaded = String(station);
      if (!fade && !matchMedia("(prefers-reduced-motion: reduce)").matches)
        active.animate([{ opacity: 0.48 }, { opacity: 1 }], {
          duration: 530,
          easing: "ease-out",
        });
    }
  };
  function draw() {
    if (!request && !disposed) request = requestAnimationFrame(redraw);
  }
  function go(i: number) {
    cancelAnimationFrame(approachFrame);
    approachFrame = 0;
    controls?.stop();
    const previous = station;
    station = i;
    position.set(0, 0, 0);
    loadDepth(i);
    yaw = i === 0 && id === "nour-109" ? 0.59 : 0;
    if (id && previous && i === 0)
      yaw = destinations(id, 0).find((p) => p.stop === previous)?.az ?? yaw;
    if (i > 0 && id) {
      const centre = framing[Number(id.slice(5)) - 101][i - 1];
      yaw = (centre - 50) * 0.045;
    }
    pitch = id ? (i === 0 ? -0.145 : i === 2 ? -0.15 : -0.035) : 0;
    zoom = 1;
    if (!photos.has(i)) {
      placePoints(panel, id, camera, false, station, space.distance);
      delete panel.dataset.loaded;
      const img = new Image();
      photos.set(i, img);
      img.onload = draw;
      img.onerror = () => {
        if (disposed || photos.get(i) !== img) return;
        photos.delete(i);
        if (station === i) {
          panel.replaceChildren();
          panel.dataset.loaded = "error";
          failed();
        }
      };
      img.src = urlFor(i);
    }
    draw();
  }
  // Move the camera toward visible doorways before crossing to the next view.
  // Off-screen destinations can still be reached directly via the bottom bar.
  function approach(i: number) {
    const point = destinations(id, station).find((p) => p.stop === i);
    const delta = (point?.az ?? yaw) - yaw;
    const turnBy = Math.atan2(Math.sin(delta), Math.cos(delta));
    if (
      !id ||
      !point ||
      Math.abs(turnBy) > 1.3 ||
      !renderer ||
      panel.dataset.loaded !== String(station) ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      go(i);
      return;
    }
    cancelAnimationFrame(approachFrame);
    controls?.stop();
    loadDepth(i);
    const start = performance.now(),
      from = position.clone(),
      angle = yaw;
    const to = new THREE.Vector3(
      Math.sin(point.az),
      0,
      -Math.cos(point.az),
    ).multiplyScalar(station ? 0.69 : 0.91);
    panel.dataset.moving = "true";
    function advance(now: number) {
      const t = THREE.MathUtils.smoothstep(now - start, 0, 490);
      position.lerpVectors(from, to, t);
      yaw = angle + turnBy * t;
      draw();
      if (t < 1) approachFrame = requestAnimationFrame(advance);
      else go(i);
    }
    approachFrame = requestAnimationFrame(advance);
  }
  function urlFor(i: number) {
    if (isNight() && id && i === 0)
      return "/nour/night/" + id.slice(5) + ".webp";
    return urls[i];
  }
  const release = onLight(() => {
    draw();
    if (!id) return;
    photos.delete(0);
    if (station !== 0) return;
    loadDepth(0);
    const next = new Image();
    photos.set(0, next);
    next.onload = () => {
      if (!disposed && station === 0 && photos.get(0) === next) {
        delete panel.dataset.loaded;
        draw();
      }
    };
    next.onerror = () => {
      if (!disposed && photos.get(0) === next) {
        photos.delete(0);
        if (station === 0) failed();
      }
    };
    next.src = urlFor(0);
  });
  function turn(dx: number, dy: number, dz = 0) {
    zoom = clamp(zoom + dz, 1, 2.45);
    yaw += dx;
    pitch = clamp(pitch + dy, -0.65, 0.65);
    draw();
  }
  function step(side: number, forward: number) {
    if (approachFrame || panel.dataset.loaded !== String(station)) return;
    const dx = side * Math.cos(yaw) + forward * Math.sin(yaw);
    const dz = side * Math.sin(yaw) - forward * Math.cos(yaw);
    position.x += dx;
    position.z += dz;
    const radius = position.length();
    const angle = Math.atan2(position.x, -position.z);
    const limit = station ? 0.71 : 0.93;
    if (radius > limit) {
      position.setLength(limit);
      const choices = destinations(id, station);
      // In rooms where a terrace is behind the bed, use the vertical gaze
      // as well as the walking direction to choose between the two.
      const score = (p: (typeof choices)[number]) =>
        Math.cos(angle - p.az) + 0.55 * Math.cos(pitch - p.el);
      const target = choices.sort((a, b) => score(b) - score(a))[0];
      // Only cross an opening when walking towards it, or backing out of a detail.
      if (
        (target &&
          Math.cos(angle - target.az) > 0.84 &&
          Math.cos(Math.atan2(dx, -dz) - target.az) > 0.64) ||
        (station && forward < 0 && Math.cos(angle - yaw) < -0.84)
      ) {
        onStop(target.stop);
        go(target.stop);
        return;
      }
    }
    draw();
  }
  const controls = id ? photoControls(panel, step) : undefined;
  function pick(x: number, y: number) {
    const rect = panel.getBoundingClientRect();
    const dx = (x - rect.left) / rect.width - 0.5;
    const dy = 0.5 - (y - rect.top) / rect.height;
    if (controls && dy < 0.1) {
      const heading = Math.atan(
        (dx *
          2 *
          Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) *
          camera.aspect) /
          zoom,
      );
      controls.walk(Math.sin(heading), Math.cos(heading), 0.39);
    } else turn(dx * 1.5, dy, !id && station && zoom === 1 ? 0.45 : 0);
  }
  function lost() {
    renderer?.dispose();
    renderer = undefined;
    draw();
  }
  canvas.addEventListener("webglcontextlost", lost);
  const observer = new ResizeObserver(draw);
  observer.observe(panel);
  go(0);
  return {
    go: approach,
    turn,
    pick,
    dispose() {
      release();
      controls?.dispose();
      controller.abort();
      cancelAnimationFrame(approachFrame);
      fade?.remove();
      disposed = true;
      observer.disconnect();
      cancelAnimationFrame(request);
      canvas.removeEventListener("webglcontextlost", lost);
      texture?.dispose();
      material.dispose();
      geometry.dispose();
      renderer?.dispose();
      renderer?.forceContextLoss();
      placePoints(panel, id, camera, false, station, space.distance);
      photos.clear();
      panel.replaceChildren();
      delete panel.dataset.loaded;
      delete panel.dataset.shaded;
      delete panel.dataset.nightSource;
      delete panel.dataset.depth;
      delete panel.dataset.position;
      delete panel.dataset.moving;
    },
  };
}
