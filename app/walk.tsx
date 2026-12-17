"use client";
import { useEffect, useEffectEvent, useRef, useState } from "react";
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
  BedDouble,
  Bath,
  Armchair,
  Trees,
  Waves,
  MapPin,
} from "lucide-react";
import { LightSwitch } from "./daylight";
import { walkingControls } from "./walk-floor";
import { sceneLight } from "./scene-light";
import {
  Footprints,
  Camera,
  ArrowUp,
  ArrowDown,
  ArrowRight,
  ArrowLeft,
} from "lucide-react";
import { photoVisit } from "./photo-visit";
import { designFor } from "@/lib/nour";
import { makeExterior } from "./riad-exterior";
import { makeRoom, outdoorName, roomParts } from "./room-scene";
import { webglRoom, findRoomPart } from "./room-stage-renderer";
import { courtyardStops, viewpoint } from "./walk-camera";
import type { RoomData } from "@/lib/workspace";
import "./walk.css";

type Props = {
  rooms: Pick<RoomData, "id" | "name" | "number">[];
  ar: boolean;
  initial?: string;
};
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

export function Walk({
  rooms,
  initial,
  ar,
  close,
}: Props & { close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const compass = useRef<SVGSVGElement>(null);
  const [id, setId] = useState(initial ?? "");
  const [stop, setStop] = useState(0);
  const entryPoint = useEffectEvent(() => stop);
  const [picked, setPicked] = useState("");
  const [pins, displayPins] = useState(true);
  const [photoError, setPhotoError] = useState(false);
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
  const [free, setFree] = useState(false);
  const hasPhotos = id ? !!designFor(id) : rooms.some((r) => designFor(r.id));
  const photographic = hasPhotos && !free;
  const sphere = photographic && (!!current || stop === 0);
  const stations = photographic
    ? current
      ? [
          "360°",
          t("Chambre", "الغرفة"),
          t("Bain", "الحمام"),
          t("Salon", "الصالون"),
          outdoorName(id, ar),
        ]
      : [
          "360°",
          t("Piscine", "المسبح"),
          t("Jardin", "الحديقة"),
          t("Vue aérienne", "من الأعلى"),
          t("Toit-terrasse", "السطح"),
        ]
    : current
      ? [
          t("Chambre", "الغرفة"),
          t("Bain", "الحمام"),
          t("Salon", "الصالون"),
          outdoorName(id, ar),
          t("Miroir", "المرآة"),
        ]
      : courtyardStops.map((s) => (ar ? s.ar : s.name));
  function travel(next: string) {
    if (!next) setFree(false);
    setPhotoError(false);
    setLost(false);
    setId(next);
    setStop(0);
    setPicked("");
    if (next === id) actions.current?.go(0);
  }
  function go(n: number) {
    host.current?.focus({ preventScroll: true });
    setPhotoError(false);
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
    delete panel.dataset.position;
    if (photographic) {
      const visit = photoVisit(
        panel,
        id,
        compass.current,
        () => setPhotoError(true),
        entryPoint(),
      );
      actions.current = visit;
      return () => {
        actions.current = null;
        visit.dispose();
      };
    }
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
    delete panel.dataset.loaded;
    delete panel.dataset.bearing;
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
        panel.dataset.position = camera.position
          .toArray()
          .map((v) => v.toFixed(3))
          .join(",");
        panel.dataset.pitch = String(
          Math.round(THREE.MathUtils.radToDeg(pitch)),
        );
        if (compass.current)
          compass.current.style.transform = "rotate(" + -bearing + "deg)";
      });
    }
    function aim(target: THREE.Vector3, blend = 1) {
      const v = target.clone().sub(camera.position);
      pitch += (Math.atan2(v.y, Math.hypot(v.x, v.z)) - pitch) * blend;
      const angle = Math.atan2(v.x, -v.z) - yaw;
      yaw += Math.atan2(Math.sin(angle), Math.cos(angle)) * blend;
      draw();
    }
    actions.current = {
      go(n) {
        const { eye, look } = viewpoint(id, room, n);
        const to = room?.walkFloor?.nearest(eye) ?? eye;
        zoom = 1;
        panel.dataset.station = String(n);
        panel.dataset.height = eye.y.toFixed(3);
        if (move && ready) move.go(to, look);
        else {
          camera.position.copy(to);
          aim(look);
        }
        ready = true;
      },
      turn(dx, dy, dz = 0) {
        if (dx || dy) move?.cancelRoute();
        yaw += dx;
        pitch = THREE.MathUtils.clamp(pitch + dy, -1.54, 1.54);
        zoom = THREE.MathUtils.clamp(zoom + dz, 0.82, 2.5);
        draw();
      },
      pick(x, y) {
        move?.stop();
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
    const releaseLight = sceneLight(
      world.scene,
      draw,
      room &&
        [room.targets.bed, room.targets.bath, room.targets.furniture].map(
          (p) => new THREE.Vector3(p.x, 2.18, p.z),
        ),
    );
    let ready = false;
    const move =
      room?.walkFloor &&
      walkingControls(
        panel,
        room.walkFloor,
        camera.position,
        () => yaw,
        draw,
        aim,
      );
    actions.current.go(entryPoint());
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
      releaseLight();
      move?.dispose();
      size.disconnect();
      cancelAnimationFrame(frame);
      actions.current = null;
      canvas.removeEventListener("webglcontextlost", failed);
      world.cleanup();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    };
  }, [id, roofIds, photographic]);
  const part = roomParts.find((p) => p.id === picked);
  return (
    <dialog
      ref={dialog}
      className="walk"
      data-photos={photographic}
      data-free={!!current && !photographic}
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
          if (drag.current || e.button !== 0) return;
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
      {photographic && (
        <div className="visit-targets" hidden={!pins || !!stop}>
          {stations.slice(1).map((name, i) => {
            const Icon = id
              ? [BedDouble, Bath, Armchair, Trees][i]
              : [Waves, Trees, House, Move3d][i];
            return (
              <button
                key={i}
                type="button"
                hidden
                data-point={i + 1}
                aria-label={name}
                title={name}
                onClick={() => go(i + 1)}
              >
                <Icon size={17} />
              </button>
            );
          })}
        </div>
      )}
      {photoError && (
        <p className="walk-error" role="alert">
          {t("Cette vue est indisponible.", "هذه الصورة غير متوفرة")}{" "}
          <button onClick={() => go(stop)}>
            {t("Réessayer", "حاول مجدداً")}
          </button>
        </p>
      )}
      <div className="walk-mode">
        <LightSwitch ar={ar} />
        {current && hasPhotos && (
          <button
            className="walk-toggle"
            aria-pressed={free}
            onClick={() => {
              setFree(!free);
              // Photo mode begins with an overview. The mirror shares the bath.
              setStop(
                free ? (stop === 4 ? 2 : stop + 1) : Math.max(0, stop - 1),
              );
              setPhotoError(false);
              setLost(false);
              setPicked("");
              host.current?.focus();
            }}
          >
            {free ? <Camera size={17} /> : <Footprints size={17} />}
            {free
              ? t("Vue photo", "الصور")
              : t("Marche 3D", "تجوّل ثلاثي الأبعاد")}
          </button>
        )}
      </div>
      {current && !photographic && !lost && (
        <div className="walk-pad" dir="ltr">
          {[
            { v: "0,1", Icon: ArrowUp, label: t("Avancer", "إلى الأمام") },
            {
              v: "-1,0",
              Icon: ArrowLeft,
              label: t("Pas à gauche", "خطوة يساراً"),
            },
            { v: "0,-1", Icon: ArrowDown, label: t("Reculer", "للخلف") },
            {
              v: "1,0",
              Icon: ArrowRight,
              label: t("Pas à droite", "خطوة يميناً"),
            },
          ].map(({ v, Icon, label }) => (
            <button key={v} data-move={v} aria-label={label}>
              <Icon size={19} />
            </button>
          ))}
        </div>
      )}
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
            {photographic && !stop && (
              <button
                aria-label={t("Points interactifs", "نقاط تفاعلية")}
                aria-pressed={pins}
                onClick={() => displayPins(!pins)}
              >
                <MapPin size={17} />
              </button>
            )}
            <Compass
              style={{ display: photographic && !sphere ? "none" : undefined }}
              ref={compass}
              size={26}
            />
            {(!photographic || sphere) && (
              <>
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
              </>
            )}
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
              {!photographic && current
                ? t(
                    "Marchez avec ZQSD, WASD ou le pavé",
                    "تحرّك بالأزرار أو WASD",
                  )
                : photographic && !sphere
                  ? t("Photo · Zoomez pour explorer", "صورة · كبّر للتفاصيل")
                  : part
                    ? part.id === "terrace"
                      ? outdoorName(id, ar)
                      : t(part.fr, part.ar)
                    : t(
                        "360° · Glissez pour regarder autour de vous",
                        "٣٦٠° · اسحب للنظر حولك",
                      )}{" "}
              {!photographic && <span>· {t("1,70 m", "١٫٧٠ م")}</span>}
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
