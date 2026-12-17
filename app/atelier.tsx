"use client";

import "./panorama.css";
import { LightSwitch } from "./daylight";
import { WalkButton } from "./walk";
import Link from "next/link";
import Image from "next/image";
import { tourImage } from "@/lib/visit";
import { designFor } from "@/lib/nour";
import { useRef, useState } from "react";
import {
  Camera,
  Maximize2,
  Minimize2,
  ArrowDown,
  ArrowUpRight,
  Bell,
  Box,
  ChevronDown,
  ChevronsUpDown,
  Clock3,
  Globe2,
  LogOut,
  MapPin,
  Menu,
  Search,
  type LucideIcon,
} from "lucide-react";
import type { RoomData, WorkspaceData } from "@/lib/workspace";
import { statusName } from "@/lib/i18n";
import { RoomStage, roomParts, outdoorName, type RoomPart } from "./room-stage";
import { BuildingStage, floorName, levels } from "./building-stage";
import {
  openRoomTickets,
  relatedChecks,
  relatedTickets,
  roomPartMarkers,
} from "./room-parts-data";
import { Avatar, Badge, Brand, Modal, RoomImage, type T } from "./ui";

type NavItem = { id: string; fr: string; ar: string; Icon: LucideIcon };
type HeaderProps = {
  ar: boolean;
  t: T;
  data: WorkspaceData;
  name: string;
  screen: string;
  items: NavItem[];
  pending: number;
  href: (screen: string) => string;
  setProperty: (id: string) => void;
  toggleLocale: () => void;
  onSearch?: () => void;
  onActivity?: () => void;
  onSignOut: () => void;
};

export function AtelierHeader({
  ar,
  t,
  data,
  name,
  screen,
  items,
  pending,
  href,
  setProperty,
  toggleLocale,
  onSearch,
  onActivity,
  onSignOut,
}: HeaderProps) {
  const [menu, setMenu] = useState(false);
  const property = data.property;

  const propertyControl = (inMenu = false) => (
    <label
      className={inMenu ? "atelier-property menu-property" : "atelier-property"}
    >
      <MapPin size={15} aria-hidden="true" />
      <span>
        <strong>{property.name}</strong>
        <small>{property.city}</small>
      </span>
      <ChevronsUpDown size={13} aria-hidden="true" />
      <select
        aria-label={t("Établissement", "المنشأة")}
        value={property.id}
        onChange={(event) => {
          setMenu(false);
          setProperty(event.target.value);
        }}
      >
        {data.properties.map((option) => (
          <option key={option.id} value={option.id}>
            {option.name}
          </option>
        ))}
      </select>
    </label>
  );

  const links = () =>
    items.map(({ id, fr, ar: arabic, Icon }) => (
      <Link
        key={id}
        href={href(id)}
        aria-current={screen === id ? "page" : undefined}
        onClick={() => setMenu(false)}
      >
        <Icon size={15} aria-hidden="true" />
        {t(fr, arabic)}
        {id === "inspections" && pending > 0 && (
          <span className="atelier-count" aria-hidden="true">
            {pending}
          </span>
        )}
      </Link>
    ));

  return (
    <header className="atelier-header" data-testid="atelier-header">
      <div className="atelier-header-inner">
        <div className="atelier-identity">
          <Link href={href(items[0].id)} aria-label="RiadOps">
            <Brand />
          </Link>
          {propertyControl()}
        </div>
        <nav
          className="atelier-nav"
          aria-label={t("Navigation principale", "التنقل الرئيسي")}
        >
          {links()}
        </nav>
        <div className="atelier-utilities">
          {onSearch && (
            <button
              className="icon-button atelier-search"
              type="button"
              aria-label={t("Rechercher", "بحث")}
              onClick={onSearch}
            >
              <Search size={18} />
            </button>
          )}
          <button
            className="button quiet atelier-language"
            type="button"
            aria-label={t("Passer en arabe", "التبديل إلى الفرنسية")}
            onClick={toggleLocale}
          >
            <Globe2 size={16} />
            <span>{ar ? "FR" : "العربية"}</span>
          </button>
          {onActivity && (
            <button
              className="icon-button bell atelier-bell"
              type="button"
              aria-label={t("Activité récente", "النشاط الأخير")}
              onClick={onActivity}
            >
              <Bell size={18} />
              {data.activity.length > 0 && <i />}
            </button>
          )}
          <details className="atelier-account">
            <summary aria-label={t("Compte de ", "حساب ") + name}>
              <Avatar name={name} />
              <ChevronDown size={12} aria-hidden="true" />
            </summary>
            <div className="atelier-account-menu">
              <strong>{name}</strong>
              <span>{statusName(data.role, ar)}</span>
              <button
                className="button quiet"
                type="button"
                onClick={onSignOut}
              >
                <LogOut size={16} />
                {t("Se déconnecter", "تسجيل الخروج")}
              </button>
            </div>
          </details>
          <button
            className="icon-button atelier-mobile-menu"
            type="button"
            aria-expanded={menu}
            aria-haspopup="dialog"
            aria-label={t("Ouvrir la navigation", "فتح التنقل")}
            onClick={() => setMenu(true)}
          >
            <Menu size={22} />
          </button>
        </div>
      </div>
      {menu && (
        <Modal title={t("Navigation", "التنقل")} close={() => setMenu(false)}>
          {propertyControl(true)}
          <nav
            className="atelier-nav-menu"
            aria-label={t("Navigation principale", "التنقل الرئيسي")}
          >
            {links()}
          </nav>
          {(onSearch || onActivity) && (
            <div className="atelier-menu-actions">
              {onSearch && (
                <button
                  type="button"
                  className="button"
                  onClick={() => {
                    setMenu(false);
                    onSearch();
                  }}
                >
                  <Search size={16} />
                  {t("Rechercher", "بحث")}
                </button>
              )}
              {onActivity && (
                <button
                  type="button"
                  className="button"
                  onClick={() => {
                    setMenu(false);
                    onActivity();
                  }}
                >
                  <Bell size={16} />
                  {t("Activité récente", "النشاط الأخير")}
                </button>
              )}
            </div>
          )}
        </Modal>
      )}
    </header>
  );
}

function roomNote(
  room: RoomData,
  tickets: RoomData["tickets"],
  part: RoomPart | undefined,
  t: T,
  ar: boolean,
) {
  const blocking = tickets.find(({ blocking }) => blocking);
  if (!part)
    return (
      blocking?.title ??
      (room.occupancy === "OCCUPIED"
        ? t("Chambre occupée", "الغرفة مشغولة")
        : statusName(room.tasks[0]?.status ?? "TODO", ar))
    );
  const ticket = relatedTickets(tickets, part)[0];
  if (ticket) return ticket.title;
  const check = relatedChecks(room, part, ar)[0];
  if (check) return check.label;
  if (part === "climate" || part === "furniture")
    return (
      room.equipment ||
      t("Aucune note d’équipement.", "لا توجد ملاحظات تجهيزات.")
    );
  return (
    room.instructions ||
    t("Aucune consigne particulière.", "لا توجد تعليمات خاصة.")
  );
}

export function PropertyAtlas({
  data,
  ar,
  t,
  href,
  ready,
  arrivals,
  secondary,
}: {
  data: WorkspaceData;
  ar: boolean;
  t: T;
  href: (screen: string, options?: Record<string, string>) => string;
  ready: number;
  arrivals: number;
  secondary: boolean;
}) {
  const [id, setId] = useState("");
  const atlas = useRef<HTMLElement>(null);
  const [part, setPart] = useState<RoomPart>();
  const [level, setLevel] = useState<string>();
  const [view, setView] = useState<"cover" | "building" | "room">(
    data.property.demo && !secondary ? "cover" : "building",
  );
  const [expanded, setExpanded] = useState(!secondary);
  const [immersive, setImmersive] = useState(false);
  const compact = secondary && !expanded;
  function toggleScene() {
    if (secondary) setExpanded(!expanded);
    else setImmersive(!immersive);
    window.scrollTo(0, 0);
  }
  const room = data.rooms.find((entry) => entry.id === id);
  const design = room && data.property.demo && designFor(room.id);
  const item = roomParts.find((option) => option.id === part);
  const tickets = room ? openRoomTickets(room) : [];
  const zones = [...new Set(data.rooms.map((entry) => entry.zone))].sort(
    (a, b) => {
      const order = (zone: string) =>
        levels.findIndex((entry) => entry.id === zone);
      return (order(a) < 0 ? 3 : order(a)) - (order(b) < 0 ? 3 : order(b));
    },
  );
  function revealView() {
    requestAnimationFrame(() => {
      const section = atlas.current;
      if (!section) return;
      const viewport = section.querySelector(
        ".room-stage-world, .building-world, .riad-cover",
      );
      if (
        section.getBoundingClientRect().top < 60 ||
        (viewport &&
          viewport.getBoundingClientRect().top > window.innerHeight * 0.6)
      ) {
        section.scrollIntoView({ block: "start" });
      }
      const active = section.querySelector<HTMLButtonElement>(
        '.atlas-index button[aria-pressed="true"]',
      );
      const strip = active?.parentElement;
      if (active && strip && strip.scrollWidth > strip.clientWidth) {
        const chip = active.getBoundingClientRect();
        const track = strip.getBoundingClientRect();
        strip.scrollBy({
          left: chip.left - track.left + (chip.width - track.width) / 2,
        });
      }
    });
  }
  function enter(next: string) {
    setId(next);
    setPart(undefined);
    setView("room");
    revealView();
  }
  function explore(zone?: string) {
    setLevel(zone || undefined);
    setView("building");
    revealView();
  }
  const summary = (
    <p className="atlas-summary">
      {t(
        ready + " sur " + data.rooms.length + " chambres prêtes",
        ready + " غرفة جاهزة من " + data.rooms.length,
      )}
      <span>
        <Clock3 size={14} />
        {t(
          arrivals + (arrivals === 1 ? " arrivée prévue" : " arrivées prévues"),
          "الوصول المتوقع " + arrivals,
        )}
      </span>
    </p>
  );
  if (!data.rooms.length)
    return (
      <section
        className="property-atlas atlas-empty"
        data-testid="property-atlas"
      >
        <h2>{data.property.name}</h2>
        <p>
          {t(
            "Ajoutez une chambre pour afficher son état dans l’atlas.",
            "أضف غرفة لعرض حالتها في الأطلس.",
          )}
        </p>
        <Link className="atlas-action" href={href("settings")}>
          {t("Configurer le riad", "إعداد الرياض")}
          <ArrowUpRight size={16} />
        </Link>
      </section>
    );
  return (
    <section
      ref={atlas}
      className="property-atlas panorama"
      data-view={view}
      data-compact={compact}
      data-immersive={immersive}
      onKeyDown={(event) => {
        if (
          event.key === "Escape" &&
          !(event.target as HTMLElement).closest("dialog") &&
          (immersive || (secondary && expanded))
        )
          toggleScene();
      }}
      data-testid="property-atlas"
      aria-label={t("Atlas du riad", "أطلس الرياض")}
    >
      <div className="scene-tools">
        {!compact && view !== "room" && <LightSwitch ar={ar} />}
        {!secondary && !immersive && (
          <button
            type="button"
            className="ops-jump"
            onClick={() => {
              const main = document.getElementById("main");
              main?.focus({ preventScroll: true });
              main?.scrollIntoView();
            }}
          >
            <ArrowDown size={16} />
            {t("Opérations", "العمليات")}
          </button>
        )}
        <button
          type="button"
          onClick={toggleScene}
          aria-pressed={secondary ? expanded : immersive}
          aria-label={
            secondary
              ? compact
                ? t("Afficher le riad en 3D", "عرض الرياض")
                : t("Réduire le riad", "تصغير الرياض")
              : immersive
                ? t("Quitter la vue immersive", "إنهاء العرض")
                : t("Vue immersive", "عرض غامر")
          }
        >
          {immersive || (secondary && expanded) ? (
            <Minimize2 size={17} />
          ) : (
            <Maximize2 size={17} />
          )}
          {secondary &&
            t(compact ? "Riad en 3D" : "Réduire", compact ? "الرياض" : "تصغير")}
        </button>
      </div>
      {compact && (
        <div className="scene-stamp">
          <strong>{data.property.name}</strong>
          {summary}
        </div>
      )}
      {view === "cover" && !compact && (
        <div className="riad-cover">
          <Image
            src="/nour/aerial.webp"
            alt={t(
              "Vue aérienne du Riad Nour",
              "الفناء الداخلي لرياض نور والمسبح والأروقة",
            )}
            fill
            priority
            sizes="(max-width: 1000px) 1000px, (max-width: 1600px) 95vw, 1500px"
          />
          <div className="cover-caption">
            <span className="atlas-kicker">
              <MapPin size={15} />
              {data.property.city}
            </span>
            <h2>{data.property.name}</h2>
            {summary}
            <WalkButton rooms={data.rooms} ar={ar} />
          </div>
          <button
            type="button"
            className="atlas-action cover-enter"
            onClick={() => explore()}
          >
            <Box size={19} />
            {t("Explorer en 3D", "استكشف بالأبعاد الثلاثة")}
            <ArrowUpRight size={18} className="directional" />
          </button>
        </div>
      )}
      <div
        className="atlas-nav"
        hidden={compact || immersive}
        role="group"
        aria-label={t("Visite du riad", "جولة في الرياض")}
      >
        {data.property.demo && (
          <button
            type="button"
            aria-pressed={view === "cover"}
            onClick={() => {
              setView("cover");
              revealView();
            }}
          >
            <Camera size={16} />
            {t("Le riad", "الرياض")}
          </button>
        )}
        <button
          type="button"
          aria-pressed={view === "building" && !level}
          onClick={() => explore()}
        >
          <Box size={16} />
          {t("Cour en 3D", "الفناء ثلاثي الأبعاد")}
        </button>
        {zones.map((zone, i) => (
          <button
            type="button"
            key={zone}
            data-zone={zone}
            aria-pressed={view === "building" && level === zone}
            onClick={() => explore(zone)}
          >
            <small>{String(i).padStart(2, "0")}</small>
            {floorName(zone, ar)}
          </button>
        ))}
        <Link href={href("rooms")}>
          {t("Chambres", "الغرف")}{" "}
          <ArrowUpRight className="directional" size={16} />
        </Link>
      </div>
      {(compact || view === "building") && (
        <div inert={compact} className="scene-stage">
          <BuildingStage
            key={compact ? "preview" : (level ?? "exterior")}
            rooms={data.rooms}
            level={compact ? undefined : level}
            ar={ar}
            onSelect={enter}
            onLevel={explore}
          />
        </div>
      )}
      {!compact && view === "room" && room && (
        <div className="atlas-suite">
          <div className="suite-brief" aria-live="polite">
            {design && (
              <div className="room-image">
                <Image
                  fill
                  unoptimized
                  alt=""
                  src={tourImage(
                    room.id,
                    part === "terrace" ? "salon" : "out",
                  )!}
                />
              </div>
            )}
            <div className="suite-info">
              <div className="suite-meta">
                <span>
                  {room.number} · {room.zone}
                  {design && (
                    <>
                      {" "}
                      · {design.area} {t("m²", "م²")}
                    </>
                  )}
                </span>
                <Badge code={room.readiness ?? "TODO"} ar={ar} />
              </div>
              <h3>{room.name}</h3>
              {design && <p>{t(design.fr, design.ar)}</p>}
              <p className="suite-note">
                {item && (
                  <strong>
                    {part === "terrace"
                      ? outdoorName(room.id, ar)
                      : t(item.fr, item.ar)}{" "}
                    ·{" "}
                  </strong>
                )}
                {roomNote(room, tickets, part, t, ar)}
              </p>
              <Link
                className="atlas-action"
                href={href("rooms", {
                  room: room.id,
                  ...(part ? { part } : {}),
                })}
              >
                {t("Ouvrir la chambre", "فتح الغرفة")}
                <ArrowUpRight className="directional" size={16} />
              </Link>
            </div>
          </div>
          <RoomStage
            key={room.id}
            ar={ar}
            variant={room.id}
            selected={part ?? null}
            onSelect={setPart}
            label={room.name}
            status={room.readiness ?? "TODO"}
            markers={roomPartMarkers(room, tickets, ar)}
          />
        </div>
      )}
      {!compact && (view === "room" || (view === "building" && !level)) && (
        <WalkButton
          rooms={data.rooms}
          ar={ar}
          initial={view === "room" ? room?.id : undefined}
        />
      )}
      <div
        className="atlas-index"
        hidden={compact}
        aria-label={t("Chambres du riad", "غرف الرياض")}
      >
        {data.rooms.map((entry) => (
          <button
            key={entry.id}
            type="button"
            data-testid="property-atlas-room"
            data-status={entry.readiness ?? "TODO"}
            aria-pressed={view === "room" && entry.id === id}
            aria-label={[
              entry.number,
              entry.name,
              statusName(entry.readiness ?? "TODO", ar),
              statusName(entry.occupancy, ar),
            ].join(" · ")}
            title={
              entry.name + " · " + statusName(entry.readiness ?? "TODO", ar)
            }
            onClick={() => enter(entry.id)}
          >
            {entry.photo && data.property.demo && (
              <RoomImage photo={entry.photo} alt="" sizes="120px" />
            )}
            <span>
              <i aria-hidden="true" />
              {entry.number}
            </span>
            <small>{entry.name.replace(/^(Suite|Chambre) /, "")}</small>
          </button>
        ))}
      </div>
    </section>
  );
}
