"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { sceneLight } from "./scene-light";
import { LightSwitch } from "./daylight";
import * as THREE from "three";
import Image from "next/image";
import { designFor } from "@/lib/nour";
import { tourImage, type PhotoView } from "@/lib/visit";
import {
  Armchair,
  Bath,
  BedDouble,
  BrickWall,
  Focus,
  Grid2X2,
  Minus,
  Plus,
  RotateCcw,
  RotateCw,
  Shirt,
  Wind,
  ScanEye,
  MapPin,
  Trees,
} from "lucide-react";
import { type RoomPart, makeRoom, roomParts, outdoorName } from "./room-scene";
import {
  findRoomPart,
  fitRoomCamera,
  visitRoom,
  homeView,
  softwareRoom,
  webglRoom,
} from "./room-stage-renderer";
import "./room-stage.css";

export { roomParts, outdoorName };
export type { RoomPart };

type StageProps = {
  ar: boolean;
  variant?: string;
  selected?: string | null;
  onSelect?: (part?: RoomPart) => void;
  compact?: boolean;
  label?: string;
  status?: string;
  markers?: Partial<Record<RoomPart, "warning" | "work" | "done">>;
};

const partIcons = {
  bed: BedDouble,
  linen: Shirt,
  bath: Bath,
  terrace: Trees,
  furniture: Armchair,
  floor: Grid2X2,
  walls: BrickWall,
  climate: Wind,
  mirror: ScanEye,
};

const viewpoints = {
  bed: { radius: 1.65, elevation: 0.32 },
  bath: { radius: 1.38, elevation: 0.48 },
  mirror: { radius: 0.86, elevation: 0.15 },
  furniture: { radius: 1.82, elevation: 0.44 },
  terrace: { radius: 1.95, elevation: 0.53 },
};
type Tour = "overview" | keyof typeof viewpoints;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function RoomStage(props: StageProps) {
  const [plan, setPlan] = useState(false);
  const [picked, choose] = useState<RoomPart>();
  const {
    variant = "",
    ar,
    onSelect,
    selected,
    label,
    markers,
    compact,
  } = props;
  if (!designFor(variant))
    return (
      <div className="visit-stage">
        <LightSwitch ar={ar} />
        <PlanStage {...props} />
      </div>
    );
  const part = selected === undefined ? picked : selected;
  const view: PhotoView =
    part === "bath" || part === "mirror"
      ? "bath"
      : part === "furniture"
        ? "salon"
        : part === "terrace"
          ? "out"
          : "bed";
  const photo = tourImage(variant, view)!;
  return (
    <div className="visit-stage">
      <LightSwitch ar={ar} />
      <button
        type="button"
        className="visit-switch"
        aria-pressed={plan}
        onClick={() => setPlan(!plan)}
      >
        {plan
          ? ar
            ? "الصور"
            : "Photos"
          : ar
            ? "مخطط ثلاثي الأبعاد"
            : "Plan 3D"}
      </button>
      {plan ? (
        <PlanStage
          {...props}
          onSelect={(id) => {
            choose(id);
            onSelect?.(id);
          }}
        />
      ) : (
        <section
          className={
            "room-stage visit-room" + (compact ? " room-stage-compact" : "")
          }
          aria-label={label}
        >
          <div className="visit-frame">
            <Image key={photo} src={photo} alt={label ?? ""} fill unoptimized />
            <strong>
              {ar
                ? {
                    bed: "الغرفة",
                    bath: "الحمام",
                    salon: "الصالون",
                    out: outdoorName(variant, true),
                  }[view]
                : {
                    bed: "Chambre",
                    bath: "Salle de bain",
                    salon: "Salon",
                    out: outdoorName(variant, false),
                  }[view]}
            </strong>
          </div>
          <div className="visit-parts">
            {roomParts.map(({ id, ar: arabic, fr }) => {
              const Icon = partIcons[id];
              const text =
                id === "terrace"
                  ? outdoorName(variant, ar)
                  : id === "furniture"
                    ? ar
                      ? "الصالون"
                      : "Salon"
                    : ar
                      ? arabic
                      : fr;
              return (
                <button
                  type="button"
                  key={id}
                  data-room-part={id}
                  aria-pressed={part === id}
                  data-tone={markers?.[id]}
                  onClick={() => {
                    const next = part === id ? undefined : id;
                    choose(next);
                    onSelect?.(next);
                  }}
                >
                  <Icon size={15} />
                  {text}
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

function PlanStage({
  ar,
  variant = "",
  selected,
  onSelect,
  compact = false,
  label,
  status,
  markers,
}: StageProps) {
  const viewport = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLElement>(null);
  const markerNodes = useRef<
    Partial<Record<RoomPart, HTMLButtonElement | null>>
  >({});
  const instructionsId = useId();
  const [picked, setPicked] = useState<RoomPart>();
  const [tour, setTour] = useState<Tour>("overview");
  const [showPins, setShowPins] = useState(true);
  const angles = useRef<Partial<Record<RoomPart, number>>>({});
  const tourRef = useRef(tour);
  const active =
    selected === undefined
      ? picked
      : roomParts.find(({ id }) => id === selected)?.id;
  const currentPart = useRef(active);
  const view = useRef({ ...homeView });
  const handlers = useRef<{
    redraw: () => void;
    pick: (x: number, y: number) => RoomPart | undefined;
  }>(null);
  const pointer = useRef<{ id: number; x: number; y: number; moved: number }>(
    null,
  );

  useEffect(() => {
    currentPart.current = active;
    handlers.current?.redraw();
  }, [active]);

  useEffect(() => {
    tourRef.current = tour;
    handlers.current?.redraw();
  }, [tour]);

  useEffect(() => {
    const shell = stage.current;
    const panel = viewport.current;
    if (!shell || !panel) return;

    const room = makeRoom(variant);
    const bounds = new THREE.Box3().setFromObject(room.model);
    angles.current = room.viewAngles;
    const overview = new THREE.OrthographicCamera(-8, 8, 5, -5, 0.1, 60);
    const inside = new THREE.PerspectiveCamera(53, 1, 0.05, 60);
    let camera: THREE.Camera = overview;
    const raycaster = new THREE.Raycaster();
    const rendererSize = new THREE.Vector2();
    const projected = new THREE.Vector3();
    let measured = { width: 0, height: 0 };
    let renderer: THREE.WebGLRenderer | undefined;
    let renderCanvas: HTMLCanvasElement | undefined;
    let drawSoftware: ReturnType<typeof softwareRoom> | undefined;
    let request = 0;
    let highlighted: RoomPart | undefined;
    const highlightedMaterials = new Map<
      THREE.MeshStandardMaterial,
      THREE.MeshStandardMaterial
    >();
    const originalMaterials = new Map<THREE.Mesh, THREE.MeshStandardMaterial>();

    function highlight() {
      if (!renderer || highlighted === currentPart.current) return;
      for (const [mesh, material] of originalMaterials)
        mesh.material = material;
      originalMaterials.clear();
      highlighted = currentPart.current;
      if (!highlighted) return;
      room.parts.get(highlighted)?.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        const material = object.material as THREE.MeshStandardMaterial;
        originalMaterials.set(object, material);
        let accent = highlightedMaterials.get(material);
        if (!accent) {
          accent = material.clone();
          accent.emissive.set(0x926644);
          accent.emissiveIntensity = 0.25;
          highlightedMaterials.set(material, accent);
        }
        object.material = accent;
      });
    }

    function switchToSoftware() {
      if (!panel || !shell) return;
      if (renderer) {
        renderer.dispose();
        renderer = undefined;
      }
      renderCanvas = document.createElement("canvas");
      panel.replaceChildren(renderCanvas);
      try {
        drawSoftware = softwareRoom(renderCanvas, room.model);
        shell.dataset.roomRenderer = "fallback";
      } catch {
        shell.dataset.roomRenderer = "unavailable";
      }
    }

    function onContextLost(event: Event) {
      event.preventDefault();
      switchToSoftware();
      redraw();
    }

    let engineCanvas: HTMLCanvasElement | undefined;
    if (compact) switchToSoftware();
    else {
      try {
        renderer = webglRoom();
        engineCanvas = renderer.domElement;
        renderCanvas = engineCanvas;
        engineCanvas.addEventListener("webglcontextlost", onContextLost);
        panel.replaceChildren(engineCanvas);
        shell.dataset.roomRenderer = "webgl";
      } catch {
        switchToSoftware();
      }
    }

    function redraw() {
      if (!shell || !renderCanvas || request) return;
      request = requestAnimationFrame(() => {
        request = 0;
        const { width, height } = measured;
        if (width <= 0 || height <= 0) return;

        const place = tourRef.current;
        if (place === "overview") {
          camera = overview;
          fitRoomCamera(overview, width, height, view.current, bounds);
        } else {
          const focus = room.targets[place];
          const { radius } = viewpoints[place];
          if (renderer) {
            camera = inside;
            visitRoom(inside, width / height, view.current, focus, radius);
          } else {
            camera = overview;
            fitRoomCamera(
              overview,
              width,
              height,
              view.current,
              bounds,
              focus,
              radius,
            );
          }
        }
        highlight();
        if (renderer) {
          const size = renderer.getSize(rendererSize);
          if (size.x !== width || size.y !== height)
            renderer.setSize(width, height, false);
          room.setInterior(
            place !== "overview",
            (place === "mirror" || place === "bath") &&
              renderer.extensions.has("EXT_color_buffer_float"),
          );
          renderer.render(room.scene, camera);
        } else drawSoftware?.(overview, width, height, currentPart.current);

        const occupied: { x: number; y: number }[] = [];
        for (const { id } of roomParts) {
          const marker = markerNodes.current[id];
          if (!marker) continue;
          projected.copy(room.targets[id]).project(camera);
          // In a close-up, leave the subject clear. The tour tabs and actual
          // geometry remain interactive. Never pin offscreen objects to an edge.
          marker.hidden =
            place !== "overview" ||
            Math.abs(projected.x) > 1 ||
            Math.abs(projected.y) > 1;
          if (marker.hidden) continue;
          const x = clamp(((projected.x + 1) * width) / 2, 20, width - 20);
          const y = clamp(((1 - projected.y) * height) / 2, 22, height - 22);
          let px = x,
            py = y;
          for (let attempt = 0; attempt < 48; attempt++) {
            if (occupied.every((p) => Math.hypot(p.x - px, p.y - py) > 36))
              break;
            const r = 12 * Math.sqrt(attempt + 1);
            px = clamp(x + Math.cos(attempt * 2.4) * r, 19, width - 19);
            py = clamp(y + Math.sin(attempt * 2.4) * r, 22, height - 22);
          }
          occupied.push({ x: px, y: py });
          marker.style.setProperty("--marker-x", px + "px");
          marker.style.setProperty("--marker-y", py + "px");
        }
        shell.dataset.roomView = place;
        shell.dataset.roomAngle = String(
          Math.round((view.current.angle * 180) / Math.PI),
        );
      });
    }

    handlers.current = {
      redraw,
      pick(clientX, clientY) {
        if (!panel) return;
        const bounds = panel.getBoundingClientRect();
        const point = new THREE.Vector2(
          ((clientX - bounds.left) / bounds.width) * 2 - 1,
          (-(clientY - bounds.top) / bounds.height) * 2 + 1,
        );
        raycaster.setFromCamera(point, camera);
        for (const item of raycaster.intersectObjects(
          [...room.parts.values()],
          true,
        )) {
          const part = findRoomPart(item.object);
          if (part) return part;
        }
      },
    };

    const observer = new ResizeObserver(([entry]) => {
      measured = {
        width: entry.contentRect.width,
        height: entry.contentRect.height,
      };
      redraw();
    });
    const releaseLight = sceneLight(
      room.scene,
      redraw,
      [room.targets.bed, room.targets.bath, room.targets.furniture].map(
        (t) => new THREE.Vector3(t.x, 2.18, t.z),
      ),
    );
    observer.observe(panel);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(request);
      engineCanvas?.removeEventListener("webglcontextlost", onContextLost);
      renderer?.dispose();
      renderer?.forceContextLoss();
      releaseLight();
      room.cleanup();
      highlightedMaterials.forEach((material) => material.dispose());
      handlers.current = null;
      panel.replaceChildren();
    };
  }, [compact, variant]);

  const name =
    label ?? (ar ? "الغرفة ثلاثية الأبعاد" : "Maquette 3D de la chambre");
  const copy = ar
    ? {
        drag: "اسحب للتدوير · المس العناصر لاستكشافها",
        left: "تدوير لليسار",
        right: "تدوير لليمين",
        reset: "إعادة ضبط العرض",
        enlarge: "تكبير",
        shrink: "تصغير",
        keys: "استخدم الأسهم للتدوير وعلامتي الزائد والناقص للتكبير والتصغير.",
        unavailable:
          "العرض ثلاثي الأبعاد غير متاح على هذا الجهاز. استخدم نقاط الاختيار.",
      }
    : {
        drag: "Glissez pour pivoter · Touchez les éléments",
        left: "Pivoter à gauche",
        right: "Pivoter à droite",
        reset: "Réinitialiser la vue",
        enlarge: "Agrandir",
        shrink: "Réduire",
        keys: "Utilisez les flèches pour pivoter et les touches plus et moins pour zoomer.",
        unavailable:
          "La maquette est indisponible sur cet appareil. Utilisez les points de sélection.",
      };

  function choose(part: RoomPart) {
    if (
      !compact &&
      (part === "bed" ||
        part === "bath" ||
        part === "mirror" ||
        part === "furniture" ||
        part === "terrace")
    )
      enter(part);
    else {
      setPicked(part);
      onSelect?.(part);
    }
  }

  function enter(place: keyof typeof viewpoints) {
    setPicked(place);
    onSelect?.(place);
    view.current = {
      angle: angles.current[place] ?? 0.24,
      elevation: viewpoints[place].elevation,
      zoom: 1,
    };
    tourRef.current = place;
    setTour(place);
    handlers.current?.redraw();
  }

  function orbit(angle: number, elevation = 0) {
    const nextAngle = view.current.angle + angle;
    view.current.angle =
      tourRef.current === "overview"
        ? clamp(nextAngle, -0.72, 1.35)
        : nextAngle;
    view.current.elevation = clamp(
      view.current.elevation + elevation,
      tourRef.current === "overview" ? 0.32 : 0.01,
      1.22,
    );
    handlers.current?.redraw();
  }

  function zoom(amount: number) {
    view.current.zoom = clamp(view.current.zoom + amount, 0.77, 2.25);
    handlers.current?.redraw();
  }

  function reset() {
    view.current = { ...homeView };
    tourRef.current = "overview";
    setTour("overview");
    setPicked(undefined);
    onSelect?.(undefined);
    handlers.current?.redraw();
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0) return;
    pointer.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      moved: 0,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const previous = pointer.current;
    if (!previous || previous.id !== event.pointerId) return;
    const x = event.clientX - previous.x;
    const y = event.clientY - previous.y;
    previous.moved += Math.abs(x) + Math.abs(y);
    if (previous.moved > 5) {
      event.currentTarget.dataset.dragging = "true";
      orbit(x * -0.009, y * 0.007);
    }
    previous.x = event.clientX;
    previous.y = event.clientY;
  }

  function endPointer(event: PointerEvent<HTMLDivElement>, canceled = false) {
    const previous = pointer.current;
    if (!previous || previous.id !== event.pointerId) return;
    pointer.current = null;
    delete event.currentTarget.dataset.dragging;
    if (canceled || previous.moved > 5) return;
    const part = handlers.current?.pick(event.clientX, event.clientY);
    if (part) choose(part);
  }

  function keys(event: KeyboardEvent<HTMLDivElement>) {
    switch (event.key) {
      case "ArrowLeft":
        orbit(-0.16);
        break;
      case "ArrowRight":
        orbit(0.16);
        break;
      case "ArrowUp":
        orbit(0, 0.1);
        break;
      case "ArrowDown":
        orbit(0, -0.1);
        break;
      case "+":
      case "=":
        zoom(0.11);
        break;
      case "-":
        zoom(-0.11);
        break;
      case "Home":
        reset();
        break;
      default:
        return;
    }
    event.preventDefault();
  }

  const controls = [
    { id: "left", name: copy.left, Icon: RotateCcw },
    { id: "right", name: copy.right, Icon: RotateCw },
    { id: "zoom-out", name: copy.shrink, Icon: Minus },
    { id: "zoom-in", name: copy.enlarge, Icon: Plus },
    { id: "reset", name: copy.reset, Icon: Focus },
  ] as const;

  function activate(control: (typeof controls)[number]["id"]) {
    switch (control) {
      case "left":
        orbit(-0.16);
        break;
      case "right":
        orbit(0.16);
        break;
      case "zoom-out":
        zoom(-0.13);
        break;
      case "zoom-in":
        zoom(0.13);
        break;
      case "reset":
        reset();
        break;
    }
  }

  return (
    <section
      className={"room-stage" + (compact ? " room-stage-compact" : "")}
      data-room-stage
      data-room-renderer="pending"
      data-room-status={status}
      aria-label={name}
      ref={stage}
    >
      <div className="room-stage-world">
        <div
          className="room-stage-canvas"
          tabIndex={0}
          role="region"
          aria-label={name}
          aria-describedby={instructionsId}
          ref={viewport}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endPointer}
          onPointerCancel={(event) => endPointer(event, true)}
          onLostPointerCapture={(event) => endPointer(event, true)}
          onKeyDown={keys}
        />
        <div className="room-stage-markers" hidden={!showPins}>
          {roomParts.map((part) => {
            const Icon = partIcons[part.id];
            const text =
              part.id === "terrace"
                ? outdoorName(variant, ar)
                : ar
                  ? part.ar
                  : part.fr;
            return (
              <button
                type="button"
                key={part.id}
                data-room-part={part.id}
                aria-pressed={part.id === active}
                data-tone={markers?.[part.id]}
                className="room-stage-marker"
                aria-label={text}
                ref={(node) => {
                  markerNodes.current[part.id] = node;
                }}
                onClick={() => choose(part.id)}
              >
                <Icon aria-hidden width={14} height={14} />
                <span aria-hidden className="room-stage-tooltip">
                  {text}
                </span>
              </button>
            );
          })}
        </div>
        <p className="room-stage-message" role="status">
          {copy.unavailable}
        </p>
      </div>
      <p id={instructionsId} className="sr-only">
        {copy.keys}
      </p>
      <div className="room-stage-dock">
        <p className="room-stage-hint">{copy.drag}</p>
        <div className="room-stage-controls">
          {tour === "overview" && !compact && (
            <button
              type="button"
              aria-pressed={showPins}
              title={ar ? "نقاط الاختيار" : "Points interactifs"}
              aria-label={ar ? "نقاط الاختيار" : "Points interactifs"}
              onClick={() => setShowPins(!showPins)}
            >
              <MapPin size={16} />
            </button>
          )}
          {controls.map(({ id, name, Icon }) => (
            <button
              type="button"
              key={id}
              data-room-control={id}
              aria-label={name}
              title={name}
              onClick={() => activate(id)}
            >
              <Icon aria-hidden size={16} />
            </button>
          ))}
        </div>
      </div>
      {!compact && (
        <div
          className="room-stage-tour"
          role="group"
          aria-label={ar ? "جولة داخل الغرفة" : "Visite intérieure"}
        >
          {(
            [
              ["overview", ar ? "الغرفة كاملة" : "Vue entière"],
              ["bed", ar ? "غرفة النوم" : "Chambre"],
              ["bath", ar ? "الحمام" : "Bain"],
              ["mirror", ar ? "المرآة" : "Miroir"],
              ["furniture", ar ? "الصالون" : "Salon"],
              ["terrace", outdoorName(variant, ar)],
            ] as const
          ).map(([place, label]) => (
            <button
              key={place}
              type="button"
              data-room-tour={place}
              aria-pressed={tour === place}
              onClick={() => (place === "overview" ? reset() : enter(place))}
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
