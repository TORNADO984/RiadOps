import { panoramaMaterial } from "./panorama-material";
import * as THREE from "three";
import { isNight, onLight } from "./daylight";
import { courtyardPhotos, tourImage } from "@/lib/visit";

// Coordinates on the source panorama, in percent. Omit destinations
// outside the frame instead of guessing where a feature is located.
// Horizontal centres of the bed, bath, salon and outdoor focal points.
const framing = [
  [38, 34, 53, 46],
  [36, 43, 50, 65],
  [64, 47, 50, 50],
  [42, 40, 49, 53],
  [49, 50, 41, 46],
  [72, 39, 50, 58],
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
function placePoints(
  panel: HTMLElement,
  id: string,
  camera: THREE.Camera,
  enabled: boolean,
) {
  const positions = anchors[id.slice(5)];
  const buttons = panel.parentElement?.querySelectorAll<HTMLButtonElement>(
    ".visit-targets button",
  );
  buttons?.forEach((button, i) => {
    const point = positions?.[i];
    if (!enabled || !point) {
      button.hidden = true;
      return;
    }
    const az = (point[0] / 100 - 0.5) * Math.PI * 2;
    const el =
      (0.5 -
        (i === 0 && id !== "nour-112" ? Math.min(61, point[1]) : point[1]) /
          100) *
      Math.PI;
    const v = new THREE.Vector3(
      Math.sin(az) * Math.cos(el),
      Math.sin(el),
      -Math.cos(az) * Math.cos(el),
    )
      .multiplyScalar(10)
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
  initial = 0,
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
  const geometry = new THREE.SphereGeometry(10, 96, 64);
  geometry.scale(-1, 1, 1);
  geometry.rotateY(-Math.PI / 2);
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
    panel.dataset.nightSource = String(img.src.includes("/nour/night/"));
    if (compass) compass.style.transform = "rotate(" + -degrees + "deg)";
    panel.dataset.shaded = String(sphere && !!renderer);
    if (sphere && renderer) {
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
      camera.fov = clamp(
        THREE.MathUtils.radToDeg(2 * Math.atan(1.12 / camera.aspect)),
        48,
        85,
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
      const scale =
        Math.max(w / img.width, h / img.height) * zoom * (sphere ? 2.4 : 1);
      const width = img.width * scale,
        height = img.height * scale;
      const y = clamp(
        (h - height) / 2 + (pitch * height) / Math.PI,
        h - height,
        0,
      );
      const x = (w - width) / 2 - (yaw * width) / (Math.PI * 2);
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
    placePoints(panel, id, camera, station === 0 && !!renderer);
    const active = sphere && renderer ? canvas : fallback;
    if (panel.firstChild !== active) panel.replaceChildren(active);
    if (panel.dataset.loaded !== String(station)) {
      panel.dataset.loaded = String(station);
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
        active.animate(
          [
            { opacity: 0.48, transform: "scale(1.09)" },
            { opacity: 1, transform: "scale(1)" },
          ],
          { duration: 530, easing: "ease-out" },
        );
    }
  };
  function draw() {
    if (!request && !disposed) request = requestAnimationFrame(redraw);
  }
  function go(i: number) {
    station = i;
    yaw = i === 0 && id === "nour-109" ? 0.59 : 0;
    if (i > 0 && id) {
      const centre = framing[Number(id.slice(5)) - 101][i - 1];
      yaw = (centre - 50) * 0.045;
    }
    pitch = id ? (i === 0 ? -0.145 : -0.035) : 0;
    zoom = 1;
    if (!photos.has(i)) {
      placePoints(panel, id, camera, false);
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
  function pick(x: number, y: number) {
    const rect = panel.getBoundingClientRect();
    const dx = (x - rect.left) / rect.width - 0.5;
    const dy = 0.5 - (y - rect.top) / rect.height;
    turn(dx * 1.5, dy, !id && station && zoom === 1 ? 0.45 : 0);
  }
  function lost() {
    renderer?.dispose();
    renderer = undefined;
    draw();
  }
  canvas.addEventListener("webglcontextlost", lost);
  const observer = new ResizeObserver(draw);
  observer.observe(panel);
  go(initial);
  return {
    go,
    turn,
    pick,
    dispose() {
      release();
      disposed = true;
      observer.disconnect();
      cancelAnimationFrame(request);
      canvas.removeEventListener("webglcontextlost", lost);
      texture?.dispose();
      material.dispose();
      geometry.dispose();
      renderer?.dispose();
      renderer?.forceContextLoss();
      placePoints(panel, id, camera, false);
      photos.clear();
      panel.replaceChildren();
      delete panel.dataset.loaded;
      delete panel.dataset.shaded;
      delete panel.dataset.nightSource;
    },
  };
}
