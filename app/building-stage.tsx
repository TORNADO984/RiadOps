"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { sceneLight } from "./scene-light";
import * as THREE from "three";
import {
  Focus,
  Minus,
  Plus,
  RotateCcw,
  RotateCw,
  View,
  Waves,
  Layers,
  ScanEye,
} from "lucide-react";
import type { RoomData } from "@/lib/workspace";
import { statusName } from "@/lib/i18n";
import { softwareRoom, webglRoom } from "./room-stage-renderer";
import { makeExterior, fitExteriorCamera } from "./riad-exterior";
import { makeFloor, fitFloorCamera } from "./riad-floor";
import "./building-stage.css";

export const levels = [
  { id: "Patio", fr: "Rez-de-chaussée", ar: "الطابق الأرضي" },
  { id: "Étage 1", fr: "Premier étage", ar: "الطابق الأول" },
  { id: "Terrasse", fr: "Toit-terrasse", ar: "السطح" },
];
export function floorName(level: string, ar: boolean) {
  const item = levels.find(({ id }) => id === level);
  return item ? (ar ? item.ar : item.fr) : level;
}
const services = [
  {
    id: "reception",
    level: "Patio",
    fr: "Accueil",
    ar: "الاستقبال",
    detail: "Arrivées et accueil des hôtes",
    detailAr: "الوصول واستقبال الضيوف",
  },
  {
    id: "patio",
    level: "Patio",
    fr: "Cour intérieure",
    ar: "الفناء الداخلي",
    detail: "Piscine, jardins et galeries",
    detailAr: "المسبح والحدائق والأروقة",
  },
  {
    id: "cuisine",
    level: "Patio",
    fr: "Cuisine",
    ar: "المطبخ",
    detail: "Préparation et service",
    detailAr: "التحضير والخدمة",
  },
  {
    id: "linge",
    level: "Étage 1",
    fr: "Lingerie",
    ar: "المغسلة",
    detail: "Linge et préparation des chambres",
    detailAr: "الغسيل وتجهيز الغرف",
  },
  {
    id: "maintenance",
    level: "Étage 1",
    fr: "Maintenance",
    ar: "الصيانة",
    detail: "Équipements et interventions",
    detailAr: "التجهيزات والتدخلات",
  },
  {
    id: "salon",
    level: "Terrasse",
    fr: "Salon",
    ar: "الصالون",
    detail: "Détente sur la terrasse",
    detailAr: "الاستراحة على السطح",
  },
  {
    id: "restaurant",
    level: "Terrasse",
    fr: "Restauration",
    ar: "المطعم",
    detail: "Repas avec vue sur le toit",
    detailAr: "الوجبات مع إطلالة من السطح",
  },
];
type Props = {
  rooms: RoomData[];
  level?: string;
  onSelect: (id: string) => void;
  onLevel: (id: string) => void;
  ar: boolean;
};

const clamp = THREE.MathUtils.clamp;
export function BuildingStage({ rooms, level, onSelect, onLevel, ar }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLElement>(null);
  const [service, setService] = useState("");
  const [aerial, setAerial] = useState(true);
  const pins = useRef(new Map<string, HTMLButtonElement>());
  const actions = useRef<{
    orbit: (yaw: number, pitch: number, scale?: number) => void;
    reset: (high?: boolean) => void;
    pick: (x: number, y: number) => string | undefined;
  }>(null);
  const drag = useRef<{ x: number; y: number; moved: number; id: number }>(
    null,
  );
  const roomList = rooms.filter((room) => room.zone === level);
  const shared = services.filter((area) => area.level === level);
  const detail = shared.find((area) => area.id === service);
  const t = (fr: string, arabic: string) => (ar ? arabic : fr);

  useEffect(() => {
    const panel = host.current;
    const shell = sceneRef.current;
    if (!panel || !shell) return;
    const floor = level ? makeFloor(rooms, level, services) : undefined;
    const space = floor ?? makeExterior();
    const camera = floor
      ? new THREE.OrthographicCamera()
      : new THREE.PerspectiveCamera();
    const raycaster = new THREE.Raycaster();
    let width = 0,
      height = 0,
      frame = 0;
    let angle = floor ? 0.19 : 0,
      elevation = 0.56,
      zoom = 1;
    let renderer: THREE.WebGLRenderer | undefined;
    let software: ReturnType<typeof softwareRoom> | undefined;
    function fallback() {
      if (!panel || !shell) return;
      renderer?.dispose();
      renderer = undefined;
      panel.replaceChildren();
      if (floor) {
        const canvas = document.createElement("canvas");
        panel.append(canvas);
        software = softwareRoom(canvas, floor.model);
      }
      shell.dataset.buildingRenderer = "fallback";
      draw();
    }
    let canvas: HTMLCanvasElement | undefined;
    try {
      renderer = webglRoom();
      canvas = renderer.domElement;
      canvas.addEventListener("webglcontextlost", fallback);
      panel.replaceChildren(canvas);
      shell.dataset.buildingRenderer = "webgl";
    } catch {
      fallback();
    }
    function draw() {
      if (frame || !shell) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (!width || !height) return;
        if (camera instanceof THREE.OrthographicCamera) {
          fitFloorCamera(camera, width / height, angle, zoom);
          software?.(camera, width, height);
        } else
          fitExteriorCamera(camera, width / height, angle, elevation, zoom);
        renderer?.render(space.scene, camera);
        for (const [id, pin] of pins.current) {
          const point = floor?.targets.get(id)?.clone().project(camera);
          pin.hidden =
            !point || Math.abs(point.x) > 0.97 || Math.abs(point.y) > 0.95;
          if (!point) continue;
          pin.style.left = (point.x + 1) * 50 + "%";
          pin.style.top = (1 - point.y) * 50 + "%";
        }
        shell.dataset.elevation = elevation.toFixed(3);
        shell.dataset.angle = angle.toFixed(3);
      });
    }
    actions.current = {
      orbit(yaw, pitch, scale = 0) {
        elevation = clamp(elevation + pitch, 0.04, 1.1);
        if (!floor) setAerial(elevation >= 0.43);
        angle += yaw;
        if (!floor && elevation < 0.43) angle = clamp(angle, -0.68, 0.68);
        zoom = clamp(zoom + scale, 0.8, 1.85);
        draw();
      },
      reset(high = false) {
        angle = floor ? 0.19 : 0;
        elevation = high ? 0.56 : 0.13;
        zoom = 1;
        draw();
      },
      pick(x, y) {
        if (!renderer && !software) return;
        const rect = panel.getBoundingClientRect();
        raycaster.setFromCamera(
          new THREE.Vector2(
            ((x - rect.left) * 2) / rect.width - 1,
            1 - ((y - rect.top) * 2) / rect.height,
          ),
          camera,
        );
        const hit = raycaster.intersectObject(space.model, true)[0];
        let node: THREE.Object3D | null = hit?.object;
        while (node && !node.userData.destination) node = node.parent;
        return node?.userData.destination;
      },
    };
    const resize = new ResizeObserver(([entry]) => {
      width = entry.contentRect.width;
      height = entry.contentRect.height;
      renderer?.setSize(width, height, false);
      draw();
    });
    const releaseLight = sceneLight(
      space.scene,
      draw,
      floor
        ? [...floor.targets.values()]
            .slice(0, 8)
            .map((p) => new THREE.Vector3(p.x, 2.55, p.z))
        : undefined,
    );
    resize.observe(panel);
    return () => {
      releaseLight();
      resize.disconnect();
      cancelAnimationFrame(frame);
      canvas?.removeEventListener("webglcontextlost", fallback);
      renderer?.dispose();
      renderer?.forceContextLoss();
      space.cleanup();
      actions.current = null;
      panel.replaceChildren();
    };
  }, [level, rooms]);

  function end(event: PointerEvent<HTMLDivElement>) {
    const prev = drag.current;
    drag.current = null;
    if (!prev || prev.id !== event.pointerId || prev.moved > 5) return;
    const id = actions.current?.pick(event.clientX, event.clientY);
    if (!id) return;
    if (rooms.some((room) => room.id === id)) onSelect(id);
    else if (shared.some((area) => area.id === id)) setService(id);
    else if (rooms.some((room) => room.zone === id)) onLevel(id);
  }
  function changeHeight(high: boolean) {
    setAerial(high);
    actions.current?.reset(high);
  }

  const name = level
    ? floorName(level, ar)
    : t("Cour intérieure en 3D", "الفناء الداخلي ثلاثي الأبعاد");
  return (
    <section
      ref={sceneRef}
      className={"building-stage " + (level ? "floor-plan" : "poolside")}
      data-building-stage
      data-building-renderer="pending"
      aria-label={name}
    >
      <div className="building-world">
        <div
          className="building-canvas"
          ref={host}
          tabIndex={0}
          role="region"
          aria-label={name}
          onPointerDown={(e) => {
            if (e.button !== 0 || !e.isPrimary) return;
            drag.current = {
              id: e.pointerId,
              x: e.clientX,
              y: e.clientY,
              moved: 0,
            };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const prev = drag.current;
            if (!prev || prev.id !== e.pointerId) return;
            const dx = e.clientX - prev.x,
              dy = e.clientY - prev.y;
            prev.moved += Math.abs(dx) + Math.abs(dy);
            if (prev.moved > 5) actions.current?.orbit(-dx * 0.006, dy * 0.005);
            prev.x = e.clientX;
            prev.y = e.clientY;
          }}
          onPointerUp={end}
          onPointerCancel={() => {
            drag.current = null;
          }}
          onLostPointerCapture={() => {
            drag.current = null;
          }}
          onKeyDown={(e) => {
            const keys: Record<string, [number, number, number]> = {
              ArrowLeft: [-0.15, 0, 0],
              ArrowRight: [0.15, 0, 0],
              ArrowUp: [0, 0.08, 0],
              ArrowDown: [0, -0.08, 0],
              "+": [0, 0, 0.12],
              "-": [0, 0, -0.12],
            };
            if (e.key === "Home") changeHeight(true);
            else if (keys[e.key]) actions.current?.orbit(...keys[e.key]);
            else return;
            e.preventDefault();
          }}
        />
        {roomList.map((room) => (
          <button
            type="button"
            key={room.id}
            className="plan-pin"
            ref={(node) => {
              if (node) pins.current.set(room.id, node);
              else pins.current.delete(room.id);
            }}
            data-building-room={room.number}
            data-status={room.readiness}
            aria-label={[
              room.number,
              room.name,
              statusName(room.readiness ?? "TODO", ar),
            ].join(" · ")}
            title={room.name}
            onClick={() => onSelect(room.id)}
          >
            <i />
            {room.number}
          </button>
        ))}
        {shared.map((area) => (
          <button
            type="button"
            className="plan-pin plan-service"
            key={area.id}
            ref={(node) => {
              if (node) pins.current.set(area.id, node);
              else pins.current.delete(area.id);
            }}
            aria-pressed={area.id === service}
            onClick={() => setService(area.id)}
          >
            {t(area.fr, area.ar)}
          </button>
        ))}
        {!level && (
          <>
            <div className="building-fallback">
              <p>
                {t(
                  "La visite 3D nécessite WebGL. Les étages et chambres restent accessibles.",
                  "العرض الخارجي يتطلب WebGL. يمكنك اختيار الطوابق والغرف.",
                )}
              </p>
            </div>
            <div className="building-preset">
              <button
                type="button"
                aria-pressed={!aerial}
                onClick={() => changeHeight(false)}
              >
                <Waves size={16} />
                {t("Piscine", "المسبح")}
              </button>
              <button
                type="button"
                aria-pressed={aerial}
                onClick={() => changeHeight(true)}
              >
                <Layers size={16} />
                {t("Vue aérienne", "من الأعلى")}
              </button>
            </div>
          </>
        )}
        <div className="building-orbit">
          {(
            [
              [RotateCcw, t("Pivoter à gauche", "تدوير لليسار"), -0.19, 0],
              [RotateCw, t("Pivoter à droite", "تدوير لليمين"), 0.19, 0],
              [Minus, t("Réduire", "تصغير"), 0, -0.15],
              [Plus, t("Agrandir", "تكبير"), 0, 0.15],
              [Focus, t("Réinitialiser la vue", "إعادة ضبط العرض"), 0, 0],
            ] as const
          ).map(([Icon, title, angle, scale]) => (
            <button
              type="button"
              title={title}
              aria-label={title}
              key={title}
              onClick={() =>
                Icon === Focus
                  ? changeHeight(true)
                  : actions.current?.orbit(angle, 0, scale)
              }
            >
              <Icon size={16} />
            </button>
          ))}
        </div>
      </div>
      {shared.length > 0 && (
        <div className="building-services">
          <ScanEye size={17} />
          {shared.map((area) => (
            <button
              type="button"
              aria-pressed={service === area.id}
              key={area.id}
              onClick={() => setService(area.id)}
            >
              {t(area.fr, area.ar)}
            </button>
          ))}
          {detail && (
            <span role="status">{t(detail.detail, detail.detailAr)}</span>
          )}
          {detail?.id === "patio" && (
            <button type="button" onClick={() => onLevel("")}>
              <View size={15} /> {t("Explorer en 3D", "جولة ثلاثية الأبعاد")}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
