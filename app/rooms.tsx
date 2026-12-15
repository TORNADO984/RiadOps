"use client";
import { useCallback, useRef, useState } from "react";
import Link from "next/link";
import { WalkButton } from "./walk";
import {
  ArrowLeft,
  ArrowUpRight,
  Box,
  CalendarDays,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  ClipboardCheck,
  Clock3,
  Grid2X2,
  Layers3,
  List,
  Plus,
  Search,
  Wrench,
} from "lucide-react";
import type { RoomData } from "@/lib/workspace";
import { cleaningGroup, Activity, timeLabel, type Views } from "./office";
import { AssignForm, IssueForm, Priority, Schedule, Technician } from "./forms";
import {
  Avatar,
  Badge,
  Empty,
  FormBox,
  Modal,
  PageHeading,
  PhotoField,
  Photos,
  RoomImage,
  RowArrow,
  SectionTitle,
  selectedFiles,
  value,
} from "./ui";
import { statusName } from "@/lib/i18n";
import { supervisor } from "@/lib/domain";
import { RoomStage, roomParts, outdoorName, type RoomPart } from "./room-stage";
import {
  openRoomTickets,
  relatedChecks,
  relatedTickets,
  roomPartMarkers,
} from "./room-parts-data";
import { designFor } from "@/lib/nour";
import { NourGallery } from "./nour-gallery";
import "./room-views.css";

function matchesRoomStatus(room: RoomData, filter: string) {
  if (!filter) return true;
  if (filter === "OCCUPIED" || filter === "VACANT")
    return room.occupancy === filter;
  if (filter === "CLEANING") return cleaningGroup(room.readiness);
  if (filter === "ATTENTION") return room.readiness !== "READY";
  return filter === room.readiness;
}

export function Board(
  props: Views & {
    filter: string;
    assignee: string;
    mode: string;
    query: string;
  },
) {
  const { data, ar, t, nav, filter, assignee, mode, query } = props;
  const [typed, setTyped] = useState(query);
  const phrase = typed
    .trim()
    .toLocaleLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
  const results = data.rooms.filter((room) => {
    return (
      [room.name, room.number, room.zone]
        .join(" ")
        .toLocaleLowerCase()
        .normalize("NFD")
        .replace(/\p{Diacritic}/gu, "")
        .includes(phrase) &&
      matchesRoomStatus(room, filter) &&
      (!assignee || room.tasks[0]?.assigneeId === assignee)
    );
  });
  const state = {
    ...(filter ? { status: filter } : {}),
    ...(assignee ? { assignee } : {}),
    ...(typed ? { q: typed } : {}),
    ...(mode === "grid" || mode === "list" ? { mode } : {}),
  };
  const change = (values: Record<string, string>) =>
    nav(
      "rooms",
      Object.fromEntries(
        Object.entries({ ...state, ...values }).filter(([, val]) =>
          Boolean(val),
        ),
      ),
    );
  return (
    <>
      <PageHeading
        title={t("Chambres", "الغرف")}
        description={t(
          "Explorez les chambres en 3D ou retrouvez vos repères dans le registre.",
          "استكشف الغرف بالأبعاد الثلاثة أو ارجع إلى سجل الغرف.",
        )}
      />
      <div className="board-controls">
        <label className="search-control">
          <Search size={19} />
          <input
            type="search"
            aria-label={t("Rechercher une chambre", "البحث عن غرفة")}
            placeholder={t("Rechercher une chambre…", "ابحث عن غرفة…")}
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
          />
        </label>
        <select
          aria-label={t("Filtrer par disponibilité", "تصفية حسب الجاهزية")}
          value={filter}
          onChange={(event) => change({ status: event.target.value })}
        >
          <option value="">{t("Tous les états", "كل الحالات")}</option>
          <optgroup label={t("Disponibilité", "الجاهزية")}>
            <option value="ATTENTION">{t("À traiter", "تتطلب إجراءً")}</option>
            <option value="CLEANING">{t("En ménage", "قيد التنظيف")}</option>
            {[
              "READY",
              "INSPECTION",
              "BLOCKED",
              "TODO",
              "IN_PROGRESS",
              "REWORK",
            ].map((code) => (
              <option value={code} key={code}>
                {statusName(code, ar)}
              </option>
            ))}
          </optgroup>
          <optgroup label={t("Occupation", "الإشغال")}>
            <option value="OCCUPIED">{t("Occupées", "مشغولة")}</option>
            <option value="VACANT">{t("Libres", "شاغرة")}</option>
          </optgroup>
        </select>
        <select
          aria-label={t("Filtrer par affectation", "تصفية حسب التعيين")}
          value={assignee}
          onChange={(event) => change({ assignee: event.target.value })}
        >
          <option value="">{t("Toute l’équipe", "كل الفريق")}</option>
          {data.staff
            .filter((member) => member.role === "HOUSEKEEPER")
            .map((member) => (
              <option key={member.id} value={member.id}>
                {member.name}
              </option>
            ))}
        </select>
        <div
          className="view-toggle atlas-toggle"
          role="group"
          aria-label={t("Présentation des chambres", "طريقة عرض الغرف")}
        >
          <button
            title={t("Vue 3D", "عرض ثلاثي الأبعاد")}
            aria-label={t("Vue 3D", "عرض ثلاثي الأبعاد")}
            aria-pressed={mode !== "grid" && mode !== "list"}
            onClick={() => change({ mode: "" })}
          >
            <Box size={18} />
          </button>
          <button
            title={t("Liste", "قائمة")}
            aria-label={t("Liste", "قائمة")}
            aria-pressed={mode === "list"}
            onClick={() => change({ mode: "list" })}
          >
            <List size={19} />
          </button>
          <button
            title={t("Grille", "شبكة")}
            aria-label={t("Grille", "شبكة")}
            aria-pressed={mode === "grid"}
            onClick={() => change({ mode: "grid" })}
          >
            <Grid2X2 size={18} />
          </button>
        </div>
      </div>
      <p className="board-count">
        {results.length} {t("chambres", "غرف")}
      </p>
      {!results.length ? (
        <Empty
          title={t("Aucune chambre trouvée", "لم يُعثر على غرف")}
          description={t(
            "Modifiez la recherche ou les filtres.",
            "غيّر البحث أو عوامل التصفية.",
          )}
        >
          {(typed || filter || assignee) && (
            <button
              className="button"
              onClick={() => {
                setTyped("");
                nav("rooms");
              }}
            >
              {t("Effacer les filtres", "مسح عوامل التصفية")}
            </button>
          )}
        </Empty>
      ) : mode === "grid" ? (
        <div className="room-grid">
          {results.map((room) => (
            <button
              className="room-card"
              key={room.id}
              onClick={() => nav("rooms", { room: room.id })}
            >
              <RoomImage
                photo={data.property.demo ? room.photo : null}
                alt=""
                sizes="(max-width:600px) 100vw, 30vw"
              />
              <div>
                <span className="room-number">
                  {room.number} · {room.zone}
                </span>
                <h2>{room.name}</h2>
                <Badge code={room.readiness ?? "TODO"} ar={ar} />
                <p>
                  {t("Ménage", "التنظيف")} ·{" "}
                  {statusName(room.tasks[0]?.status ?? "TODO", ar)}
                  <br />
                  {room.tasks[0]?.assignee?.name ??
                    t("Sans affectation", "غير معيّن")}
                  {room.arrival && <> · {timeLabel(room.arrival, data, ar)}</>}
                  {room.tickets.some(
                    (ticket) => ticket.blocking && ticket.status !== "CLOSED",
                  ) && (
                    <>
                      <br />
                      {
                        room.tickets.find(
                          (ticket) =>
                            ticket.blocking && ticket.status !== "CLOSED",
                        )?.title
                      }
                    </>
                  )}
                </p>
              </div>
            </button>
          ))}
        </div>
      ) : mode === "list" ? (
        <div className="panel board-list">
          <div className="board-list-head">
            <span>{t("Chambre", "الغرفة")}</span>
            <span>{t("Disponibilité", "الجاهزية")}</span>
            <span>{t("Affectation", "التعيين")}</span>
            <span>{t("Arrivée", "الوصول")}</span>
            <span />
          </div>
          {results.map((room) => (
            <button
              key={room.id}
              className="board-row"
              onClick={() => nav("rooms", { room: room.id })}
            >
              <span className="room-with-thumb">
                <RoomImage
                  photo={data.property.demo ? room.photo : null}
                  alt=""
                  sizes="46px"
                />
                <span className="room-cell">
                  <strong>{room.name}</strong>
                  <small>
                    {room.number} · {room.zone}
                    {room.tickets.some(
                      (x) => x.blocking && x.status !== "CLOSED",
                    ) && (
                      <>
                        <br />
                        {
                          room.tickets.find(
                            (x) => x.blocking && x.status !== "CLOSED",
                          )?.title
                        }
                      </>
                    )}
                  </small>
                </span>
              </span>
              <span className="board-status">
                <Badge code={room.readiness ?? "TODO"} ar={ar} />
                <small>
                  {t("Ménage", "التنظيف")} ·{" "}
                  {statusName(room.tasks[0]?.status ?? "TODO", ar)}
                </small>
              </span>
              <span className="board-staff">
                {room.tasks[0]?.assignee ? (
                  <>
                    <Avatar name={room.tasks[0].assignee.name} />
                    {room.tasks[0].assignee.name}
                  </>
                ) : (
                  "—"
                )}
              </span>
              <span className="board-arrival">
                {timeLabel(room.arrival, data, ar)}
              </span>
              <RowArrow />
            </button>
          ))}
        </div>
      ) : (
        <RoomAtlas {...props} rooms={results} />
      )}
    </>
  );
}

type RoomModelProps = Views & {
  room: RoomData;
  compact?: boolean;
  initialPart?: RoomPart;
  checked?: number[];
};

function RoomModel(props: RoomModelProps) {
  const { room, ar, t, compact, initialPart, checked } = props;
  const [part, setPart] = useState<RoomPart | undefined>(initialPart);
  const tickets = openRoomTickets(room);
  const markers = roomPartMarkers(room, tickets, ar, checked);

  return (
    <>
      <RoomStage
        ar={ar}
        variant={room.id}
        label={room.name}
        status={room.readiness ?? room.tasks[0]?.status ?? tickets[0]?.status}
        selected={part}
        onSelect={setPart}
        compact={compact}
        markers={markers}
      />
      <RoomPartContext {...props} part={part} tickets={tickets} />
      <p className="room-model-caption">
        <Layers3 size={14} aria-hidden="true" />
        {t(
          "Maquette illustrative · données d’exploitation en direct",
          "نموذج توضيحي · بيانات التشغيل الحية",
        )}
      </p>
    </>
  );
}

function RoomPartContext({
  room,
  ar,
  t,
  href,
  data,
  part,
  tickets,
  checked,
}: RoomModelProps & { part?: RoomPart; tickets: RoomData["tickets"] }) {
  const zone = roomParts.find(({ id }) => id === part);
  const links = part ? relatedTickets(tickets, part) : tickets;
  const checks = part ? relatedChecks(room, part, ar, checked) : [];
  const showCleaningNotes =
    data.role !== "TECHNICIAN" &&
    (!part ||
      part === "bed" ||
      part === "linen" ||
      part === "bath" ||
      part === "mirror" ||
      part === "floor" ||
      part === "walls" ||
      part === "terrace");
  const showEquipment = !part || part === "furniture" || part === "climate";

  return (
    <section
      className="room-part-context"
      data-testid="room-part-context"
      data-part={part ?? "overview"}
    >
      <div className="part-heading">
        <Box size={18} aria-hidden="true" />
        <h3 aria-live="polite">
          {part === "terrace"
            ? outdoorName(room.id, ar)
            : zone
              ? ar
                ? zone.ar
                : zone.fr
              : t("Vue d’ensemble", "نظرة عامة")}
        </h3>
        {!part && <Badge code={room.occupancy} ar={ar} />}
      </div>
      {!part && (
        <p className="part-help">
          {t(
            "Touchez un élément de la maquette pour consulter son état et ses consignes.",
            "المس عنصراً في النموذج لعرض حالته وتعليماته.",
          )}
        </p>
      )}
      {!!checks.length && (
        <ul className="room-part-checks">
          {checks.map((step) => (
            <li key={step.index}>
              <span
                aria-label={
                  step.done ? t("Terminée", "مكتملة") : t("À faire", "للتنفيذ")
                }
                role="img"
              >
                {step.done ? (
                  <Check size={15} />
                ) : (
                  <span className="part-open-step" />
                )}
              </span>
              {step.label}
            </li>
          ))}
        </ul>
      )}
      {part && showCleaningNotes && room.instructions && (
        <p className="part-note">
          <strong>{t("Consignes de la chambre", "تعليمات الغرفة")}</strong>
          {room.instructions}
        </p>
      )}
      {part && showEquipment && room.equipment && (
        <p className="part-note">
          <strong>{t("Équipement de la chambre", "تجهيزات الغرفة")}</strong>
          {room.equipment}
        </p>
      )}
      {!!links.length && (
        <ul className="room-part-tickets">
          {links.map((ticket) => (
            <li key={ticket.id}>
              <Link href={href("maintenance", { ticket: ticket.id })}>
                <Wrench size={15} aria-hidden="true" />
                <span>{ticket.title}</span>
                <Badge
                  code={ticket.blocking ? "BLOCKED" : ticket.status}
                  ar={ar}
                />
                <ArrowUpRight
                  size={14}
                  className="directional"
                  aria-hidden="true"
                />
              </Link>
            </li>
          ))}
        </ul>
      )}
      {part &&
        !links.length &&
        !checks.length &&
        !(showCleaningNotes && room.instructions) &&
        !(showEquipment && room.equipment) && (
          <p className="part-help">
            {t(
              "Aucune consigne ni intervention associée à cet élément.",
              "لا توجد تعليمات أو أعمال صيانة مرتبطة بهذا العنصر.",
            )}
          </p>
        )}
    </section>
  );
}

function RoomAtlas(props: Views & { rooms: RoomData[] }) {
  const { rooms, ar, t, href } = props;
  const [selected, setSelected] = useState<string>();
  const model = useRef<HTMLElement>(null);
  const room = rooms.find(({ id }) => id === selected) ?? rooms[0];
  const design = designFor(room.id);
  const zones = new Map<string, RoomData[]>();
  for (const entry of rooms) {
    const group = zones.get(entry.zone);
    if (group) group.push(entry);
    else zones.set(entry.zone, [entry]);
  }

  return (
    <div className="room-atlas" data-testid="room-atlas">
      <section className="room-atlas-focus" ref={model}>
        <div className="room-atlas-focus-header">
          <div>
            <p className="room-atlas-overline">
              {room.zone} <span aria-hidden="true">/</span> {room.number}
              {design && (
                <>
                  {" "}
                  · {design.area} {t("m²", "م²")}
                </>
              )}
            </p>
            <h2 aria-live="polite">{room.name}</h2>
            {design && (
              <p className="room-signature">{t(design.fr, design.ar)}</p>
            )}
          </div>
          <Badge code={room.readiness ?? "TODO"} ar={ar} />
        </div>
        <WalkButton rooms={rooms} ar={ar} initial={room.id} />
        <RoomModel {...props} room={room} key={room.id} />
        <div className="room-atlas-focus-footer">
          <div className="room-atlas-assignment">
            <span>{t("Affectation", "التعيين")}</span>
            <strong>
              {room.tasks[0]?.assignee?.name ??
                t("Sans affectation", "غير معيّن")}
            </strong>
          </div>
          <Link
            className="button primary"
            href={href("rooms", { room: room.id })}
          >
            {t("Ouvrir la chambre", "فتح الغرفة")}
            <ArrowUpRight size={16} className="directional" />
          </Link>
        </div>
      </section>
      <section
        className="room-atlas-register"
        aria-labelledby="room-atlas-register-title"
      >
        <div className="room-atlas-register-header">
          <Layers3 size={21} />
          <h2 id="room-atlas-register-title">
            {t("Les chambres par zone", "الغرف حسب المنطقة")}
          </h2>
        </div>
        {Array.from(zones, ([name, section]) => (
          <div className="room-atlas-zone" key={name}>
            <h3>{name}</h3>
            <div className="room-atlas-zone-rooms">
              {section.map((entry) => (
                <button
                  type="button"
                  className="room-atlas-tile"
                  key={entry.id}
                  aria-pressed={entry.id === room.id}
                  data-testid={"atlas-room-" + entry.number}
                  data-room-status={entry.readiness}
                  data-room-occupancy={entry.occupancy}
                  onClick={(event) => {
                    setSelected(entry.id);
                    if (
                      event.detail &&
                      matchMedia("(max-width: 850px)").matches
                    )
                      model.current?.scrollIntoView({ block: "start" });
                  }}
                >
                  {props.data.property.demo && entry.photo ? (
                    <RoomImage photo={entry.photo} alt="" sizes="72px" />
                  ) : (
                    <span className="room-atlas-little-room" aria-hidden="true">
                      <span />
                      <i />
                    </span>
                  )}
                  <span className="room-atlas-tile-info">
                    <small>
                      {entry.number}
                      {entry.occupancy === "OCCUPIED" &&
                        " · " + statusName(entry.occupancy, ar)}
                    </small>
                    <strong>{entry.name}</strong>
                    <Badge code={entry.readiness ?? "TODO"} ar={ar} />
                  </span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}

function RoomModelDisclosure(props: RoomModelProps) {
  const { t } = props;
  const [open, setOpen] = useState(false);
  const connect = useCallback((details: HTMLDetailsElement | null) => {
    if (details?.open) setOpen(true);
  }, []);
  return (
    <details
      className="room-model-disclosure"
      ref={connect}
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary className="button">
        <Box size={17} />
        <span className="open-room-model">
          {t("Voir la chambre en 3D", "عرض الغرفة بالأبعاد الثلاثة")}
        </span>
        <span className="close-room-model">
          {t("Fermer la vue 3D", "إغلاق العرض الثلاثي الأبعاد")}
        </span>
      </summary>
      {open && (
        <div>
          <RoomModel {...props} compact />
        </div>
      )}
    </details>
  );
}

export function RoomDetail(
  props: Views & { room: RoomData; initialPart?: RoomPart },
) {
  const { data, room, ar, t, nav, initialPart } = props;
  const design = data.property.demo && designFor(room.id);
  const [modal, setModal] = useState("");
  const task = room.tasks[0];
  const blocks = room.tickets.filter(
    (ticket) => ticket.blocking && ticket.status !== "CLOSED",
  );
  const clean = task?.status ?? "TODO";
  const readiness = room.readiness ?? "TODO";
  const activity = data.activity.filter((item) => item.roomId === room.id);
  const inspections = activity.filter((item) =>
    ["approve", "rework", "submit"].includes(item.event),
  );
  const gallery = [
    ...room.tasks.flatMap((item) => item.photos),
    ...room.tickets.flatMap((item) => item.photos),
  ];
  return (
    <>
      <button className="text-button back-link" onClick={() => nav("rooms")}>
        <ArrowLeft size={17} className="directional" />
        {t("Toutes les chambres", "كل الغرف")}
      </button>
      <PageHeading
        title={room.name}
        description={
          room.number +
          " · " +
          room.zone +
          (design
            ? " · " +
              design.area +
              t(" m²", " م²") +
              " · " +
              t(design.fr, design.ar)
            : "")
        }
        actions={
          <>
            <button className="button" onClick={() => setModal("schedule")}>
              <CalendarDays size={17} />
              {t("Horaires", "المواعيد")}
            </button>
            <button
              className="button primary"
              onClick={() => setModal("assign")}
              disabled={["IN_PROGRESS", "INSPECTION"].includes(clean)}
            >
              <Plus size={17} />
              {t("Assigner le ménage", "تعيين التنظيف")}
            </button>
          </>
        }
      />
      <div className="detail-layout spatial-room-detail">
        <div>
          <section
            className="detail-room-model"
            data-testid="detail-room-model"
            data-room-status={readiness}
            data-room-occupancy={room.occupancy}
          >
            <div className="detail-room-model-heading">
              <Box size={19} />
              <h2>{t("Intérieur interactif", "التصميم الداخلي التفاعلي")}</h2>
              <WalkButton rooms={data.rooms} ar={ar} initial={room.id} />
            </div>
            <RoomModel {...props} key={initialPart ?? "overview"} />
          </section>
        </div>
        <div className="detail-room-ledger">
          <section className="panel room-meta spatial-readiness">
            <SectionTitle title={t("Disponibilité", "الجاهزية")} />
            <Badge code={readiness} ar={ar} />
            <div className="reason-list">
              {clean !== "APPROVED" && (
                <p>
                  <ClipboardCheck size={17} />
                  {t("Ménage", "التنظيف")} · {statusName(clean, ar)}
                </p>
              )}
              {blocks.map((ticket) => (
                <button
                  key={ticket.id}
                  className="text-button"
                  onClick={() => nav("maintenance", { ticket: ticket.id })}
                >
                  <CircleAlert size={17} />
                  {ticket.title}
                </button>
              ))}
              {readiness === "READY" && (
                <p>
                  <Check size={17} />
                  {t(
                    "Ménage approuvé, aucun blocage.",
                    "التنظيف معتمد ولا توجد عوائق.",
                  )}
                </p>
              )}
            </div>
            <dl className="meta-list">
              <div>
                <dt>{t("Ménage", "التنظيف")}</dt>
                <dd>{statusName(clean, ar)}</dd>
              </div>
              <div>
                <dt>{t("Occupation", "الإشغال")}</dt>
                <dd>{statusName(room.occupancy, ar)}</dd>
              </div>
              <div>
                <dt>{t("Arrivée prévue", "الوصول المتوقع")}</dt>
                <dd>{timeLabel(room.arrival, data, ar)}</dd>
              </div>
              <div>
                <dt>{t("Départ prévu", "المغادرة المتوقعة")}</dt>
                <dd>{timeLabel(room.departure, data, ar)}</dd>
              </div>
              <div>
                <dt>{t("Personnel assigné", "الموظف المعيّن")}</dt>
                <dd>{task?.assignee?.name ?? "—"}</dd>
              </div>
            </dl>
            {clean === "INSPECTION" && (
              <button
                className="button primary full"
                onClick={() => nav("inspections", { room: room.id })}
              >
                {t("Inspecter cette chambre", "تفتيش هذه الغرفة")}
              </button>
            )}
          </section>
          <section className="panel room-meta">
            <SectionTitle
              title={t("Maintenance", "الصيانة")}
              action={t("Signaler", "الإبلاغ")}
              onAction={() => setModal("issue")}
            />
            {room.tickets.length ? (
              room.tickets.map((ticket) => (
                <button
                  className="ticket-mini"
                  key={ticket.id}
                  onClick={() => nav("maintenance", { ticket: ticket.id })}
                >
                  <span>{ticket.title}</span>
                  <Badge code={ticket.status} ar={ar} />
                </button>
              ))
            ) : (
              <p className="muted">
                {t(
                  "Aucun ticket pour cette chambre.",
                  "لا توجد بلاغات لهذه الغرفة.",
                )}
              </p>
            )}
          </section>
        </div>
        <div className="detail-room-reference">
          {(gallery.length > 0 || design) && (
            <section className="panel gallery-panel spatial-reference-gallery">
              {design && <NourGallery key={room.id} room={room} t={t} />}
              {gallery.length > 0 && (
                <div className="gallery-caption">
                  <Camera size={16} />
                  {t("Photos opérationnelles", "صور العمليات")}
                </div>
              )}
              <Photos items={gallery} t={t} />
            </section>
          )}
          <section className="panel room-info">
            <SectionTitle title={t("Préparer la chambre", "تجهيز الغرفة")} />
            <h3>{t("Consignes de ménage", "تعليمات التنظيف")}</h3>
            <p>
              {room.instructions ||
                t("Aucune consigne spécifique.", "لا توجد تعليمات خاصة.")}
            </p>
            <h3>{t("Équipement", "التجهيزات")}</h3>
            <p>
              {room.equipment ||
                t("Aucune note d’équipement.", "لا توجد ملاحظات للتجهيزات.")}
            </p>
          </section>
          <section className="panel recent-panel">
            <SectionTitle
              title={t("Historique des inspections", "سجل التفتيش")}
            />
            <Activity {...props} items={inspections} />
          </section>
        </div>
      </div>
      <section className="panel recent-panel">
        <SectionTitle title={t("Activité de la chambre", "نشاط الغرفة")} />
        <Activity {...props} items={activity} />
      </section>
      {modal === "assign" && (
        <Modal
          title={t("Assigner un ménage", "تعيين مهمة تنظيف")}
          close={() => setModal("")}
        >
          <AssignForm {...props} done={() => setModal("")} />
        </Modal>
      )}
      {modal === "schedule" && (
        <Modal
          title={t("Occupation et horaires", "الإشغال والمواعيد")}
          close={() => setModal("")}
        >
          <Schedule {...props} done={() => setModal("")} />
        </Modal>
      )}
      {modal === "issue" && (
        <Modal
          title={t("Signaler un incident", "الإبلاغ عن مشكلة")}
          close={() => setModal("")}
        >
          <IssueForm
            {...props}
            done={(ticket) => {
              setModal("");
              nav("maintenance", { ticket });
            }}
          />
        </Modal>
      )}
    </>
  );
}

export function MyTasks(props: Views & { selected?: RoomData }) {
  const { data, ar, t, href, selected } = props;
  const list = data.rooms.filter(
    (room) => room.tasks[0] && room.tasks[0].status !== "APPROVED",
  );
  if (selected && selected.tasks[0])
    return (
      <CleaningTask key={selected.tasks[0].id} {...props} room={selected} />
    );
  return (
    <>
      <PageHeading
        title={t("Mes tâches", "مهامي")}
        description={data.property.name}
      />
      {list.length ? (
        <div className="task-list">
          {list.map((room) => {
            const task = room.tasks[0];
            return (
              <Link
                className="panel task-entry"
                key={room.id}
                href={href("tasks", { room: room.id })}
                data-room-status={task.status}
              >
                <span
                  className="task-mark room-atlas-task-mark"
                  aria-hidden="true"
                >
                  <span className="room-atlas-little-room">
                    <span />
                    <i />
                  </span>
                </span>
                <span>
                  <strong>{room.name}</strong>
                  <small>
                    {room.number} · {room.zone}
                    {room.arrival && " · " + timeLabel(room.arrival, data, ar)}
                  </small>
                  <Badge code={task.status} ar={ar} />
                </span>
                <RowArrow />
              </Link>
            );
          })}
        </div>
      ) : (
        <Empty
          title={t("Aucune tâche à effectuer", "لا توجد مهام")}
          description={t(
            "Vos prochaines affectations apparaîtront ici.",
            "ستظهر مهامك القادمة هنا.",
          )}
        />
      )}
    </>
  );
}
function CleaningTask(props: Views & { room: RoomData }) {
  const { data, room, t, ar, nav, send } = props;
  const task = room.tasks[0];
  const [list, setList] = useState(task.checked);
  const [issue, setIssue] = useState(false);
  const items =
    ar && task.checklistAr.length === task.checklist.length
      ? task.checklistAr
      : task.checklist;
  return (
    <>
      <button className="text-button back-link" onClick={() => nav("tasks")}>
        <ArrowLeft size={18} className="directional" />
        {t("Mes tâches", "مهامي")}
      </button>
      <PageHeading
        title={room.name}
        description={room.number + " · " + room.zone}
      />
      <div className="cleaning-wrap">
        <section className="panel cleaning-card">
          <div className="cleaning-intro">
            <Badge code={task.status} ar={ar} />
            {room.arrival && (
              <span>
                <Clock3 size={17} />
                {t("Arrivée", "الوصول")} {timeLabel(room.arrival, data, ar)}
              </span>
            )}
          </div>
          <RoomModelDisclosure {...props} checked={list} />
          {room.instructions && (
            <p className="instructions">{room.instructions}</p>
          )}
          {task.status === "REWORK" && (
            <p className="form-error">{task.reworkReason}</p>
          )}
          {["TODO", "REWORK"].includes(task.status) && (
            <FormBox
              t={t}
              ar={ar}
              label={t("Démarrer le ménage", "بدء التنظيف")}
              submit={async () => {
                await send({
                  action: "clean",
                  taskId: task.id,
                  version: task.version,
                  intent: "start",
                });
                setList(task.checked);
              }}
            />
          )}
          {task.status === "INSPECTION" && (
            <p className="instructions">
              {t(
                "Le ménage a été envoyé à l’équipe d’inspection.",
                "أُرسلت مهمة التنظيف إلى فريق التفتيش.",
              )}
            </p>
          )}
          {task.status === "IN_PROGRESS" && (
            <>
              <SectionTitle
                title={t("Liste de contrôle", "قائمة التحقق")}
                description={
                  list.length +
                  " / " +
                  items.length +
                  " " +
                  t("étapes terminées", "خطوات مكتملة")
                }
              />
              <progress
                max={items.length}
                value={list.length}
                aria-label={t("Progression du ménage", "تقدم التنظيف")}
              />
              <FormBox
                t={t}
                ar={ar}
                submit={async (form, button) => {
                  if (button === "submit" && list.length !== items.length)
                    throw new Error("checklist");
                  await send(
                    {
                      action: "clean",
                      taskId: task.id,
                      version: task.version,
                      intent: button ?? "save",
                      checked: list,
                      note: value(form, "note"),
                    },
                    selectedFiles(form),
                  );
                }}
              >
                <div className="check-items">
                  {items.map((item, i) => (
                    <label key={i}>
                      <input
                        type="checkbox"
                        checked={list.includes(i)}
                        onChange={(event) =>
                          setList(
                            event.target.checked
                              ? [...list, i]
                              : list.filter((index) => index !== i),
                          )
                        }
                      />
                      <span>{item}</span>
                    </label>
                  ))}
                </div>
                <label>
                  {t("Note pour l’inspection", "ملاحظة للتفتيش")}
                  <textarea
                    name="note"
                    maxLength={2000}
                    defaultValue={task.note ?? ""}
                    rows={2}
                  />
                </label>
                <PhotoField key={task.photos.length} t={t} />
                <Photos items={task.photos} t={t} />
                <div className="actions">
                  <button type="submit" value="save" className="button">
                    {t("Garder le brouillon", "حفظ المسودة")}
                  </button>
                  <button
                    type="submit"
                    value="submit"
                    className="button primary"
                  >
                    {t("Envoyer à l’inspection", "إرسال للتفتيش")}
                  </button>
                </div>
              </FormBox>
            </>
          )}
        </section>
        <button
          className="button full issue-button"
          onClick={() => setIssue(true)}
        >
          <CircleAlert size={18} />
          {t("Signaler un problème", "الإبلاغ عن مشكلة")}
        </button>
      </div>
      {issue && (
        <Modal
          title={t("Signaler un problème", "الإبلاغ عن مشكلة")}
          close={() => setIssue(false)}
        >
          <IssueForm {...props} done={() => setIssue(false)} />
        </Modal>
      )}
    </>
  );
}

export function Inspections(props: Views & { selected?: RoomData }) {
  const { data, ar, t, nav, send, selected } = props;
  const queue = data.rooms.filter(
    (room) => room.tasks[0]?.status === "INSPECTION",
  );
  const room = queue.find((item) => item.id === selected?.id) ?? queue[0];
  const task = room?.tasks[0];
  const next = room && queue[queue.indexOf(room) + 1];
  const prev = room && queue[queue.indexOf(room) - 1];
  return (
    <>
      <PageHeading
        title={t("Inspections", "التفتيش")}
        description={
          queue.length +
          " " +
          t("chambres en attente de contrôle", "غرف بانتظار التفتيش")
        }
      />
      {room && task ? (
        <div className="inspection-layout spatial-inspection-layout">
          <nav
            className="panel queue"
            aria-label={t("File d’inspection", "قائمة التفتيش")}
          >
            {queue.map((item) => (
              <button
                className={room.id === item.id ? "selected" : ""}
                aria-pressed={room.id === item.id}
                key={item.id}
                onClick={() => nav("inspections", { room: item.id })}
              >
                <span className="queue-number">{item.number}</span>
                <span>
                  <strong>{item.name}</strong>
                  <small>{item.tasks[0].assignee?.name ?? "—"}</small>
                </span>
                <RowArrow />
              </button>
            ))}
          </nav>
          <section className="panel inspection-card" key={task.id}>
            <SectionTitle
              title={room.name}
              description={room.zone + " · " + (task.assignee?.name ?? "—")}
            />
            <div className="inspection-controls">
              <button
                className="button"
                disabled={!prev}
                onClick={() => prev && nav("inspections", { room: prev.id })}
              >
                <ChevronLeft className="directional" size={17} />
                {t("Précédente", "السابقة")}
              </button>
              <button
                className="button"
                disabled={!next}
                onClick={() => next && nav("inspections", { room: next.id })}
              >
                {t("Suivante", "التالية")}
                <ChevronRight className="directional" size={17} />
              </button>
            </div>
            <RoomModelDisclosure {...props} room={room} />
            <ul className="review-list">
              {(ar ? task.checklistAr : task.checklist).map((item, i) => (
                <li key={i}>
                  <Check size={17} />
                  {item}
                </li>
              ))}
            </ul>
            {task.note && <p className="instructions">{task.note}</p>}
            <Photos items={task.photos} t={t} />
            <FormBox
              t={t}
              ar={ar}
              submit={async (form, intent) => {
                await send({
                  action: "clean",
                  taskId: task.id,
                  version: task.version,
                  intent: intent ?? "approve",
                  note: value(form, "reason"),
                });
                const fallback = next ?? prev;
                nav(
                  "inspections",
                  fallback ? { room: fallback.id } : undefined,
                );
              }}
            >
              <label>
                {t("Motif en cas de retouche", "سبب طلب إعادة التنظيف")}
                <textarea name="reason" maxLength={2000} rows={3} />
              </label>
              <div className="actions">
                <button className="button" value="rework" type="submit">
                  {t("Demander une retouche", "طلب إعادة التنظيف")}
                </button>
                <button
                  className="button primary"
                  value="approve"
                  type="submit"
                >
                  <Check size={17} />
                  {t("Approuver le ménage", "اعتماد التنظيف")}
                </button>
              </div>
            </FormBox>
          </section>
        </div>
      ) : (
        <Empty
          title={t("File d’inspection à jour", "قائمة التفتيش محدّثة")}
          description={t(
            "Les chambres soumises par l’équipe apparaîtront ici.",
            "ستظهر هنا الغرف التي يرسلها الفريق للتفتيش.",
          )}
        />
      )}
    </>
  );
}

export function Maintenance(
  props: Views & { selected: string; onNew: () => void },
) {
  const { data, ar, t, nav, send, selected, onNew } = props;
  const lead = supervisor(data.role);
  const list = data.rooms.flatMap((room) =>
    room.tickets.map((ticket) => ({ room, ticket })),
  );
  const focus = list.find((item) => item.ticket.id === selected);
  const [filter, setFilter] = useState("");
  const [phrase, setPhrase] = useState("");
  const results = list.filter(
    ({ ticket, room }) =>
      (!filter ||
        (filter === "BLOCKED"
          ? ticket.blocking && ticket.status !== "CLOSED"
          : ticket.status === filter)) &&
      [ticket.title, room.name, room.number]
        .join(" ")
        .toLocaleLowerCase()
        .includes(phrase.trim().toLocaleLowerCase()),
  );
  if (focus) {
    const { ticket, room } = focus;
    const closed = ticket.status === "CLOSED";
    const history = data.activity.filter(
      (item) => item.subjectId === ticket.id,
    );
    return (
      <div key={ticket.id}>
        <button
          className="text-button back-link"
          onClick={() => nav("maintenance")}
        >
          <ArrowLeft className="directional" size={17} />
          {t("Tous les tickets", "كل البلاغات")}
        </button>
        <PageHeading
          title={ticket.title}
          description={room.name + " · " + room.number}
          actions={<Badge code={ticket.status} ar={ar} />}
        />
        <div className="detail-layout">
          <div>
            <section className="panel ticket-detail">
              <SectionTitle
                title={t("Détails du signalement", "تفاصيل البلاغ")}
              />
              <p>{ticket.description}</p>
              <Photos items={ticket.photos} t={t} />
              <RoomModelDisclosure
                {...props}
                room={room}
                initialPart={
                  roomParts.find(
                    ({ id }) => relatedTickets([ticket], id).length > 0,
                  )?.id
                }
              />
            </section>
            <section className="panel recent-panel">
              <SectionTitle
                title={t("Historique et commentaires", "السجل والتعليقات")}
              />
              <Activity {...props} items={history} />
              {!closed && (
                <div className="section-form">
                  <FormBox
                    t={t}
                    ar={ar}
                    clear
                    label={t("Publier le commentaire", "نشر تعليق")}
                    submit={(form) =>
                      send(
                        {
                          action: "repair",
                          ticketId: ticket.id,
                          version: ticket.version,
                          intent: "comment",
                          note: value(form, "note"),
                        },
                        selectedFiles(form),
                      )
                    }
                  >
                    <label>
                      {t("Commentaire", "تعليق")}
                      <textarea name="note" maxLength={2000} rows={3} />
                    </label>
                    <PhotoField t={t} key={ticket.photos.length} />
                  </FormBox>
                </div>
              )}
            </section>
          </div>
          <section className="panel room-meta">
            <SectionTitle title={t("Intervention", "الإصلاح")} />
            <Badge code={ticket.priority} ar={ar} />
            {ticket.blocking && (
              <p className="blocking-note">
                <CircleAlert size={16} />
                {t("Bloque la disponibilité", "يمنع جاهزية الغرفة")}
              </p>
            )}
            <dl className="meta-list">
              <div>
                <dt>{t("Technicien", "الفني")}</dt>
                <dd>{ticket.assignee?.name ?? "—"}</dd>
              </div>
            </dl>
            {!closed && lead && (
              <FormBox
                t={t}
                ar={ar}
                label={t("Mettre à jour le ticket", "تحديث البلاغ")}
                submit={(form) =>
                  send({
                    action: "repair",
                    ticketId: ticket.id,
                    version: ticket.version,
                    intent: "dispatch",
                    assignee: value(form, "assignee") || null,
                    priority: value(form, "priority"),
                    blocking: form.has("blocking"),
                  })
                }
              >
                <Technician {...props} initial={ticket.assigneeId} />
                <Priority {...props} initial={ticket.priority} />
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    name="blocking"
                    defaultChecked={ticket.blocking}
                  />
                  {t("Bloquant", "مانع للجاهزية")}
                </label>
              </FormBox>
            )}
            {!closed &&
              ((lead && ticket.status === "RESOLVED") ||
                (!lead && ["OPEN", "WORKING"].includes(ticket.status))) && (
                <div className="repair-actions">
                  <FormBox
                    t={t}
                    ar={ar}
                    submit={(form, intent) =>
                      send({
                        action: "repair",
                        ticketId: ticket.id,
                        version: ticket.version,
                        intent,
                        note: value(form, "note"),
                      })
                    }
                  >
                    {!lead && (
                      <label>
                        {t("Note d’intervention", "ملاحظة الإصلاح")}
                        <textarea name="note" maxLength={2000} rows={2} />
                      </label>
                    )}
                    {lead ? (
                      <button
                        className="button primary full"
                        type="submit"
                        value="close"
                      >
                        {t("Confirmer la clôture", "تأكيد الإغلاق")}
                      </button>
                    ) : (
                      <>
                        {ticket.status === "OPEN" && (
                          <button
                            className="button full"
                            type="submit"
                            value="work"
                          >
                            {t("Démarrer l’intervention", "بدء الإصلاح")}
                          </button>
                        )}
                        <button
                          className="button primary full"
                          type="submit"
                          value="resolve"
                        >
                          {t("Marquer comme résolu", "وضع علامة تم الإصلاح")}
                        </button>
                      </>
                    )}
                  </FormBox>
                </div>
              )}
          </section>
        </div>
      </div>
    );
  }
  return (
    <>
      <PageHeading
        title={t("Maintenance", "الصيانة")}
        description={t(
          "Suivez les interventions et les incidents qui affectent les chambres.",
          "تابع الإصلاحات والمشكلات التي تؤثر على الغرف.",
        )}
        actions={
          lead && (
            <button className="button primary" onClick={onNew}>
              <Plus size={18} />
              {t("Nouveau ticket", "بلاغ جديد")}
            </button>
          )
        }
      />
      <div className="board-controls">
        <label className="search-control">
          <Search size={19} />
          <input
            type="search"
            aria-label={t("Rechercher un ticket", "البحث عن بلاغ")}
            value={phrase}
            onChange={(event) => setPhrase(event.target.value)}
            placeholder={t("Rechercher un ticket…", "ابحث عن بلاغ…")}
          />
        </label>
        <select
          aria-label={t("État du ticket", "حالة البلاغ")}
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
        >
          <option value="">{t("Tous les tickets", "كل البلاغات")}</option>
          {["OPEN", "WORKING", "RESOLVED", "CLOSED", "BLOCKED"].map((code) => (
            <option key={code} value={code}>
              {statusName(code, ar)}
            </option>
          ))}
        </select>
      </div>
      {results.length ? (
        <div className="panel ticket-list">
          {results
            .sort(
              (a, b) =>
                Number(b.ticket.blocking && b.ticket.status !== "CLOSED") -
                Number(a.ticket.blocking && a.ticket.status !== "CLOSED"),
            )
            .map(({ room, ticket }) => (
              <button
                className="ticket-row"
                key={ticket.id}
                onClick={() => nav("maintenance", { ticket: ticket.id })}
              >
                <span
                  className={
                    "metric-icon " + (ticket.blocking ? "clay" : "green")
                  }
                >
                  <Wrench size={19} />
                </span>
                <span className="room-cell">
                  <strong>{ticket.title}</strong>
                  <small>
                    {room.number} · {room.name}
                    {ticket.assignee && " · " + ticket.assignee.name}
                  </small>
                </span>
                <Badge code={ticket.status} ar={ar} />
                <span className="ticket-priority">
                  <Badge code={ticket.priority} ar={ar} />
                </span>
                <RowArrow />
              </button>
            ))}
        </div>
      ) : (
        <Empty
          title={t("Aucun ticket à afficher", "لا توجد بلاغات لعرضها")}
          description={t(
            "Les interventions correspondant à vos filtres apparaîtront ici.",
            "ستظهر هنا الإصلاحات المطابقة لعوامل التصفية.",
          )}
        />
      )}
    </>
  );
}
