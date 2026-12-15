"use client";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import {
  X,
  Compass,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  RotateCw,
  Minus,
  Plus,
  Focus,
  House,
  Move3d,
} from "lucide-react";
import { makeExterior } from "./riad-exterior";
import { makeRoom, outdoorName, roomParts } from "./room-scene";
import { webglRoom, findRoomPart } from "./room-stage-renderer";
import { courtyardStops, viewpoint } from "./walk-camera";
import type { RoomData } from "@/lib/workspace";
import "./walk.css";

type Props = { rooms: RoomData[]; ar: boolean; initial?: string };
export function WalkButton(props: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className="walk-launch"
        onClick={() => setOpen(true)}
      >
        <Move3d size={19} />
        {props.ar ? "جولة ٣٦٠°" : "Visite 360°"}
      </button>
      {open && <Walk {...props} close={() => setOpen(false)} />}
    </>
  );
}

function Walk({ rooms, initial, ar, close }: Props & { close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const compass = useRef<SVGSVGElement>(null);
  const [id, setId] = useState(initial ?? "");
  const [stop, setStop] = useState(0);
  const [picked, setPicked] = useState("");
  const [lost, setLost] = useState(false);
  const index = rooms.findIndex((r) => r.id === id);
  const current = rooms[index];
  const roofIds = rooms
    .filter((r) => r.id === "nour-111" || r.id === "nour-112")
    .map((r) => r.id)
    .join(",");
  const actions = useRef<{
    turn: (dx: number, dy: number, zoom?: number) => void;
    go: (index: number) => void;
    pick: (x: number, y: number) => void;
  }>(null);
  const drag = useRef<{
    x: number;
    y: number;
    d: number;
    pointer: number;
  } | null>(null);
  const t = (fr: string, arabic: string) => (ar ? arabic : fr);
  const stations = current
    ? [
        t("Chambre", "الغرفة"),
        t("Bain", "الحمام"),
        t("Salon", "الصالون"),
        outdoorName(id, ar),
        t("Miroir", "المرآة"),
      ]
    : courtyardStops.map((s) => (ar ? s.ar : s.name));
  function travel(next: string) {
    setId(next);
    setStop(0);
    setPicked("");
    if (next === id) actions.current?.go(0);
  }
  function go(n: number) {
    setStop(n);
    setPicked("");
    actions.current?.go(n);
  }
  function nextRoom(step: number) {
    travel(
      rooms[((index + step + 1 + rooms.length + 1) % (rooms.length + 1)) - 1]
        ?.id ?? "",
    );
  }
  useEffect(() => {
    const modal = dialog.current!;
    modal.showModal();
    host.current?.focus();
    return () => modal.close();
  }, []);
  useEffect(() => {
    const panel = host.current!;
    let renderer: THREE.WebGLRenderer;
    function failed() {
      setLost(true);
    }
    try {
      renderer = webglRoom();
    } catch {
      requestAnimationFrame(failed);
      return;
    }
    const canvas = renderer.domElement;
    panel.replaceChildren(canvas);
    canvas.addEventListener("webglcontextlost", failed);
    const room = id ? makeRoom(id, true) : undefined;
    room?.setInterior(true, renderer.extensions.has("EXT_color_buffer_float"));
    const world = room ?? makeExterior();
    const camera = new THREE.PerspectiveCamera(70, 1, 0.035, 240);
    const ray = new THREE.Raycaster();
    let yaw = 0,
      pitch = 0,
      zoom = 1,
      frame = 0,
      width = 0,
      height = 0;
    function draw() {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (!width || !height) return;
        camera.aspect = width / height;
        camera.fov = THREE.MathUtils.clamp(
          THREE.MathUtils.radToDeg(2 * Math.atan(1.03 / camera.aspect)),
          56,
          94,
        );
        camera.zoom = zoom;
        camera.rotation.set(pitch, -yaw, 0, "YXZ");
        camera.updateProjectionMatrix();
        renderer.render(world.scene, camera);
        const bearing =
          ((Math.round(THREE.MathUtils.radToDeg(yaw)) % 360) + 360) % 360;
        panel.dataset.bearing = String(bearing);
        panel.dataset.pitch = String(
          Math.round(THREE.MathUtils.radToDeg(pitch)),
        );
        if (compass.current)
          compass.current.style.transform = "rotate(" + -bearing + "deg)";
      });
    }
    function aim(target: THREE.Vector3) {
      const v = target.clone().sub(camera.position);
      pitch = Math.atan2(v.y, Math.hypot(v.x, v.z));
      yaw = Math.atan2(v.x, -v.z);
      draw();
    }
    actions.current = {
      go(n) {
        const { eye, look } = viewpoint(id, room, n);
        camera.position.copy(eye);
        zoom = 1;
        panel.dataset.station = String(n);
        panel.dataset.height = eye.y.toFixed(3);
        aim(look);
      },
      turn(dx, dy, dz = 0) {
        yaw += dx;
        pitch = THREE.MathUtils.clamp(pitch + dy, -1.54, 1.54);
        zoom = THREE.MathUtils.clamp(zoom + dz, 0.82, 2.5);
        draw();
      },
      pick(x, y) {
        const rect = panel.getBoundingClientRect();
        ray.setFromCamera(
          new THREE.Vector2(
            ((x - rect.left) * 2) / rect.width - 1,
            1 - ((y - rect.top) * 2) / rect.height,
          ),
          camera,
        );
        const hit = ray.intersectObject(world.model, true)[0];
        if (!hit) return;
        const part = findRoomPart(hit.object);
        if (part && room) {
          setPicked(part);
          aim(room.targets[part]);
          return;
        }
        const dest = hit.object.userData.destination;
        if (dest === "nour-111" || dest === "nour-112") {
          if (roofIds.split(",").includes(dest)) {
            setId(dest);
            setStop(0);
            setPicked("");
            return;
          }
        }
        aim(hit.point);
      },
    };
    actions.current.go(0);
    const size = new ResizeObserver(([entry]) => {
      width = entry.contentRect.width;
      height = entry.contentRect.height;
      if (width && height) {
        renderer.setSize(width, height, false);
        draw();
      }
    });
    size.observe(panel);
    return () => {
      size.disconnect();
      cancelAnimationFrame(frame);
      actions.current = null;
      canvas.removeEventListener("webglcontextlost", failed);
      world.cleanup();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    };
  }, [id, roofIds]);
  const part = roomParts.find((p) => p.id === picked);
  return (
    <dialog
      ref={dialog}
      className="walk"
      dir={ar ? "rtl" : "ltr"}
      aria-label={t("Visite 360°", "جولة ٣٦٠°")}
      onCancel={close}
    >
      <div
        ref={host}
        className="walk-world"
        tabIndex={0}
        role="region"
        aria-label={t(
          "Regardez autour de vous avec les flèches",
          "استخدم الأسهم للنظر حولك",
        )}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return;
          drag.current = {
            x: e.clientX,
            y: e.clientY,
            d: 0,
            pointer: e.pointerId,
          };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const p = drag.current;
          if (!p || e.pointerId !== p.pointer) return;
          const x = e.clientX - p.x,
            y = e.clientY - p.y;
          p.d += Math.abs(x) + Math.abs(y);
          p.x = e.clientX;
          p.y = e.clientY;
          if (p.d > 4) actions.current?.turn(-x * 0.006, y * 0.005);
        }}
        onPointerUp={(e) => {
          if (drag.current?.pointer === e.pointerId && drag.current.d < 5)
            actions.current?.pick(e.clientX, e.clientY);
          drag.current = null;
        }}
        onLostPointerCapture={() => {
          drag.current = null;
        }}
        onWheel={(e) =>
          actions.current?.turn(0, 0, -Math.sign(e.deltaY) * 0.09)
        }
        onKeyDown={(e) => {
          const keys: Record<string, [number, number, number]> = {
            ArrowRight: [Math.PI / 12, 0, 0],
            ArrowLeft: [-Math.PI / 12, 0, 0],
            ArrowDown: [0, -0.14, 0],
            ArrowUp: [0, 0.14, 0],
            "+": [0, 0, 0.12],
            "=": [0, 0, 0.12],
            "-": [0, 0, -0.12],
          };
          if (e.key === "Home") go(stop);
          else if (keys[e.key]) actions.current?.turn(...keys[e.key]);
          else return;
          e.preventDefault();
        }}
      />
      <div className="walk-top">
        <button
          onClick={() => travel("")}
          aria-label={t("Cour intérieure", "الفناء الداخلي")}
        >
          <House size={19} />
        </button>
        <button
          onClick={() => nextRoom(-1)}
          aria-label={t("Lieu précédent", "السابق")}
        >
          <ChevronLeft className="directional" size={18} />
        </button>
        <select
          value={id}
          aria-label={t("Destination", "الوجهة")}
          onChange={(e) => travel(e.target.value)}
        >
          <option value="">{t("Cour intérieure", "الفناء الداخلي")}</option>
          {rooms.map((r) => (
            <option key={r.id} value={r.id}>
              {r.number} · {r.name}
            </option>
          ))}
        </select>
        <button
          onClick={() => nextRoom(1)}
          aria-label={t("Lieu suivant", "التالي")}
        >
          <ChevronRight className="directional" size={18} />
        </button>
        <button
          className="walk-exit"
          onClick={close}
          aria-label={t("Quitter la visite", "إنهاء الجولة")}
        >
          <X size={21} />
        </button>
      </div>
      {lost ? (
        <p className="walk-error">
          {t(
            "Activez WebGL pour la visite à 360°. Les plans restent disponibles en quittant la visite.",
            "فعّل WebGL للجولة. يمكنك العودة للمخططات.",
          )}
        </p>
      ) : (
        <>
          <div className="walk-tools">
            <Compass ref={compass} size={26} />
            <button
              aria-label={t("Tourner à gauche", "يسار")}
              onClick={() => actions.current?.turn(-Math.PI / 6, 0)}
            >
              <RotateCcw size={18} />
            </button>
            <button
              aria-label={t("Tourner à droite", "يمين")}
              onClick={() => actions.current?.turn(Math.PI / 6, 0)}
            >
              <RotateCw size={18} />
            </button>
            <button
              aria-label={t("Éloigner", "تصغير")}
              onClick={() => actions.current?.turn(0, 0, -0.15)}
            >
              <Minus size={18} />
            </button>
            <button
              aria-label={t("Rapprocher", "تكبير")}
              onClick={() => actions.current?.turn(0, 0, 0.15)}
            >
              <Plus size={18} />
            </button>
            <button
              aria-label={t("Recentrer", "إعادة توسيط")}
              onClick={() => go(stop)}
            >
              <Focus size={18} />
            </button>
          </div>
          <div className="walk-bottom">
            <p aria-live="polite">
              {part
                ? part.id === "terrace"
                  ? outdoorName(id, ar)
                  : t(part.fr, part.ar)
                : t(
                    "360° · Glissez pour regarder autour de vous",
                    "٣٦٠° · اسحب للنظر حولك",
                  )}{" "}
              <span>· {t("1,70 m", "١٫٧٠ م")}</span>
            </p>
            <div>
              {stations.map((label, i) => (
                <button key={i} aria-pressed={stop === i} onClick={() => go(i)}>
                  {label}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </dialog>
  );
}
