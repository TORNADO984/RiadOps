import { WalkFloor } from "./walk-floor";
import * as THREE from "three";
import { plans } from "./room-architecture-plans";
import { Suite } from "./room-architecture-suite";
import { makeLookingGlass, makeSurroundings } from "./room-surroundings";

export const roomParts = [
  { id: "bed", fr: "Lit", ar: "السرير" },
  { id: "linen", fr: "Linge", ar: "الأغطية" },
  { id: "bath", fr: "Salle de bain", ar: "الحمام" },
  { id: "terrace", fr: "Fenêtre", ar: "النافذة" },
  { id: "furniture", fr: "Mobilier", ar: "الأثاث" },
  { id: "floor", fr: "Sol & zellige", ar: "الأرضية والزليج" },
  { id: "walls", fr: "Murs et finitions", ar: "الجدران والتشطيبات" },
  { id: "climate", fr: "Climatisation", ar: "التكييف" },
  { id: "mirror", fr: "Miroir", ar: "المرآة" },
] as const;

export type RoomPart = (typeof roomParts)[number]["id"];

export function outdoorName(variant: string, ar: boolean) {
  switch (planFor(variant).outside) {
    case "garden":
      return ar ? "الحديقة" : "Jardin";
    case "pool":
      return ar ? "المسبح" : "Piscine";
    case "terrace":
      return ar ? "الشرفة" : "Terrasse";
    default:
      return ar ? "النافذة" : "Fenêtre";
  }
}

export function planFor(name: string) {
  const demo = /^nour-(\d+)$/.exec(name);
  if (demo && plans[Number(demo[1]) - 101]) return plans[Number(demo[1]) - 101];
  if (name === "suite-rose") return plans[5];
  const hash = [...name].reduce(
    (value, letter) => (value * 31 + letter.charCodeAt(0)) >>> 0,
    0,
  );
  return plans[hash % plans.length];
}

export function makeRoom(name: string, walk = false) {
  const plan = planFor(name);
  const scene = new THREE.Scene();
  const model = new THREE.Group();
  scene.add(model);
  const parts = new Map<RoomPart, THREE.Group>();
  for (const { id } of roomParts) {
    const part = new THREE.Group();
    part.name = id;
    part.userData.part = id;
    model.add(part);
    parts.set(id, part);
  }

  const studio = new Suite(plan.width, plan.depth, plan.colors);
  if (walk) studio.walkFloor = new WalkFloor(plan.width, plan.depth);
  plan.build(studio, plan.colors);
  const dispose = studio.finish(parts);
  // Keep ceilings separate so the same room remains open in the cutaway.
  let disposeRoof: (() => void) | undefined;
  if (walk && studio.roof) {
    const { height: h, width: w, depth: d } = studio.roof;
    const roof = new Suite(plan.width, plan.depth, plan.colors);
    const ceiling = new THREE.Group();
    roof.box("walls", w / 2, h + 0.04, d / 2, w, 0.1, d, 0xffebc9);
    const n = Math.ceil(w / 1.04);
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) * w) / n;
      roof.box(
        "walls",
        x,
        h - 0.051,
        d / 2,
        0.135,
        0.106,
        d,
        plan.colors.cedar,
      );
      roof.box("walls", x, h - 0.107, d / 2, 0.018, 0.009, d, 0xba843c);
    }
    roof.disk("walls", w / 2, h - 0.14, d / 2, 0.2, 0.08, 0xba843c, 12);
    roof.lamp("walls", w / 2, h - 0.585, d / 2, 0.12);
    disposeRoof = roof.finish(new Map([["walls", ceiling]]));
    ceiling.children.forEach((mesh) => (mesh.castShadow = false));
    parts.get("walls")!.add(ceiling);
  }
  const radius = Math.hypot(plan.width, plan.depth) * 0.53;
  const sky = new THREE.HemisphereLight(0xfff5e5, 0x9a8277, 1.87);
  const sun = new THREE.DirectionalLight(0xffe4c0, 2.34);
  sun.position.set(6.6, 11.4, 5.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = sun.shadow.camera.bottom = -radius;
  sun.shadow.camera.right = sun.shadow.camera.top = radius;
  sun.shadow.camera.near = 0.5;
  sun.shadow.camera.far = 32;
  sun.shadow.normalBias = 0.019;
  sun.shadow.bias = -0.00018;
  const fill = new THREE.DirectionalLight(0xeaf5ff, 0.624);
  fill.position.set(-6, 6, -4);
  scene.add(sky, sun, fill);

  const horizon = new THREE.Color(0xacdafa);
  const haze = new THREE.Fog(0xffe7ca, 6, 22);
  let surroundings: ReturnType<typeof makeSurroundings> | undefined;
  let mirror: ReturnType<typeof makeLookingGlass>;
  return {
    scene,
    model,
    walkFloor: studio.walkFloor,
    targets: studio.targets,
    viewAngles: studio.viewAngles,
    parts,
    setInterior(inside: boolean, reflect: boolean) {
      if (inside && !surroundings) {
        surroundings = makeSurroundings(studio);
        scene.add(surroundings.group);
      }
      if (reflect && !mirror) {
        mirror = makeLookingGlass(studio, parts);
        if (mirror) scene.add(mirror);
      }
      scene.background = inside ? horizon : null;
      scene.fog = inside ? haze : null;
      if (surroundings) surroundings.group.visible = inside;
      if (mirror) mirror.visible = inside && reflect;
    },
    cleanup() {
      mirror?.geometry.dispose();
      mirror?.dispose();
      surroundings?.cleanup();
      disposeRoof?.();
      dispose();
      sun.shadow.dispose();
    },
  };
}
