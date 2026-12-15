"use client";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowDownToLine,
  ArrowRight,
  BedDouble,
  CalendarDays,
  CheckCircle2,
  CircleAlert,
  ClipboardCheck,
  ClipboardList,
  Clock3,
  LayoutDashboard,
  Plus,
  Printer,
  Search,
  Settings2,
  Sparkles,
  Users,
  Wrench,
  X,
} from "lucide-react";
import type { RoomData, WorkspaceData } from "@/lib/workspace";
import { supervisor } from "@/lib/domain";
import { eventName, statusName } from "@/lib/i18n";
import {
  Avatar,
  Badge,
  Empty,
  Modal,
  PageHeading,
  RoomImage,
  reloadWorkspace,
  RowArrow,
  SectionTitle,
  setDocumentLanguage,
  type Send,
  type T,
} from "./ui";
import { Board, Inspections, Maintenance, MyTasks, RoomDetail } from "./rooms";
import { Settings, IssueForm, AssignForm } from "./forms";
import { AtelierHeader, PropertyAtlas } from "./atelier";
import { roomParts } from "./room-stage";

const allNav = [
  { id: "today", fr: "Aujourd’hui", ar: "اليوم", Icon: LayoutDashboard },
  { id: "rooms", fr: "Chambres", ar: "الغرف", Icon: BedDouble },
  { id: "tasks", fr: "Mes tâches", ar: "مهامي", Icon: ClipboardList },
  { id: "inspections", fr: "Inspections", ar: "التفتيش", Icon: ClipboardCheck },
  { id: "maintenance", fr: "Maintenance", ar: "الصيانة", Icon: Wrench },
  { id: "reports", fr: "Rapports", ar: "التقارير", Icon: CalendarDays },
  { id: "settings", fr: "Paramètres", ar: "الإعدادات", Icon: Settings2 },
];
export type Nav = (screen: string, options?: Record<string, string>) => void;
export type Views = {
  data: WorkspaceData;
  ar: boolean;
  t: T;
  nav: Nav;
  href: (screen: string, options?: Record<string, string>) => string;
  send: Send;
};
type Shortcut = "assign" | "issue" | "activity" | "search" | null;
const metrics = [
  {
    id: "READY",
    fr: "Prêtes",
    ar: "جاهزة",
    color: "green",
    Icon: CheckCircle2,
  },
  {
    id: "CLEANING",
    fr: "En ménage",
    ar: "قيد التنظيف",
    color: "blue",
    Icon: Sparkles,
  },
  {
    id: "INSPECTION",
    fr: "À inspecter",
    ar: "بانتظار التفتيش",
    color: "gold",
    Icon: ClipboardCheck,
  },
  {
    id: "BLOCKED",
    fr: "Bloquées",
    ar: "محجوبة",
    color: "clay",
    Icon: CircleAlert,
  },
];
export const cleaningGroup = (state: string | null) =>
  !["READY", "BLOCKED", "INSPECTION"].includes(state ?? "");
export function counts(rooms: RoomData[]) {
  return metrics.map((metric) => ({
    ...metric,
    count: rooms.filter((room) =>
      metric.id === "CLEANING"
        ? cleaningGroup(room.readiness)
        : room.readiness === metric.id,
    ).length,
  }));
}
export function timeLabel(
  value: string | Date | null,
  data: WorkspaceData,
  ar: boolean,
) {
  const local =
    value &&
    data.localDates[typeof value === "string" ? value : value.toISOString()];
  const time = local ? local.slice(11, 16) : "—";
  return ar
    ? time.replace(/\d/g, (digit) => "٠١٢٣٤٥٦٧٨٩"[Number(digit)])
    : time;
}
function dateLabel(day: string, ar: boolean) {
  return new Intl.DateTimeFormat(ar ? "ar-MA" : "fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(day + "T12:00:00Z"));
}
export function Activity({
  data,
  ar,
  t,
  items,
}: Pick<Views, "data" | "ar" | "t"> & { items: WorkspaceData["activity"] }) {
  return items.length ? (
    <ul className="activity-list">
      {items.map((item) => {
        const Icon =
          item.event === "issue"
            ? Wrench
            : item.event === "approve"
              ? CheckCircle2
              : item.event === "assigned"
                ? Users
                : ClipboardList;
        return (
          <li key={item.id}>
            <span
              className={
                "activity-icon " + (item.event === "issue" ? "clay" : "green")
              }
            >
              <Icon size={16} />
            </span>
            <div>
              <strong>{eventName(item.event, ar)}</strong>
              <span>
                {item.actor.name}
                {item.room ? " · " + item.room.name : ""}
                {item.detail ? " · " + item.detail : ""}
              </span>
            </div>
            <time dateTime={item.at}>{timeLabel(item.at, data, ar)}</time>
          </li>
        );
      })}
    </ul>
  ) : (
    <p className="muted section-empty">
      {t("Aucune activité à afficher.", "لا يوجد نشاط لعرضه.")}
    </p>
  );
}

export function Office({
  data,
  name,
  initialAr,
}: {
  data: WorkspaceData;
  name: string;
  initialAr: boolean;
}) {
  const router = useRouter();
  const path = usePathname();
  const query = useSearchParams();
  const [ar, setAr] = useState(initialAr);
  const [shortcut, setShortcut] = useState<Shortcut>(null);
  const [toast, setToast] = useState("");
  const lead = supervisor(data.role);
  const allowed = allNav.filter(({ id }) =>
    lead
      ? id !== "tasks"
      : data.role === "HOUSEKEEPER"
        ? id === "tasks"
        : id === "maintenance",
  );
  const selected = query.get("view") ?? "";
  const screen = allowed.some((x) => x.id === selected)
    ? selected
    : allowed[0].id;
  const room = data.rooms.find((item) => item.id === query.get("room"));
  const t: T = (fr, arabic) => (ar ? arabic : fr);
  const href = (next: string, options: Record<string, string> = {}) => {
    const params = new URLSearchParams({
      p: data.property.id,
      ...(next === "today" ? {} : { view: next }),
      ...options,
    });
    return path + "?" + params;
  };
  const nav: Nav = (next, options) => {
    setShortcut(null);
    router.push(href(next, options), { scroll: true });
  };
  useEffect(() => setDocumentLanguage(ar), [ar]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 4200);
    return () => clearTimeout(timer);
  }, [toast]);
  const send: Send = useCallback(
    async (input, files = []) => {
      const payload = new FormData();
      payload.set("data", JSON.stringify(input));
      files.forEach((file) => payload.append("photos", file));
      const post = await fetch(
        "/api/properties/" + data.property.id + "/operations",
        { method: "POST", body: payload },
      ).catch(() => null);
      if (!post) throw new Error("network");
      const result = await post.json().catch(() => ({}));
      if (!post.ok) throw new Error(result.error ?? "network");
      router.refresh();
      setToast(ar ? "تم الحفظ بنجاح." : "Modifications enregistrées.");
      return result;
    },
    [ar, data.property.id, router],
  );
  const views: Views = { data, ar, t, nav, href, send };
  const pending = data.rooms.filter(
    (room) => room.tasks[0]?.status === "INSPECTION",
  ).length;
  const [search, setSearch] = useState("");
  const isDetail = screen === "rooms" && !!room;
  const showShortcut = (item: Shortcut) => {
    setSearch("");
    setShortcut(item);
  };
  let page: ReactNode;
  if (isDetail && room)
    page = (
      <RoomDetail
        key={room.id}
        {...views}
        room={room}
        initialPart={roomParts.find(({ id }) => id === query.get("part"))?.id}
      />
    );
  else if (screen === "rooms")
    page = (
      <Board
        {...views}
        filter={query.get("status") || ""}
        assignee={query.get("assignee") || ""}
        mode={query.get("mode") || "atlas"}
        query={query.get("q") || ""}
      />
    );
  else if (screen === "tasks") page = <MyTasks {...views} selected={room} />;
  else if (screen === "inspections")
    page = <Inspections {...views} selected={room} />;
  else if (screen === "maintenance")
    page = (
      <Maintenance
        {...views}
        selected={query.get("ticket") || ""}
        onNew={() => showShortcut("issue")}
      />
    );
  else if (screen === "reports") page = <Report {...views} />;
  else if (screen === "settings") page = <Settings {...views} setAr={setAr} />;
  else
    page = (
      <Today
        {...views}
        onAssign={() => showShortcut("assign")}
        onActivity={() => showShortcut("activity")}
      />
    );

  return (
    <div className="app-frame atelier-shell" dir={ar ? "rtl" : "ltr"}>
      <a className="skip-link" href="#main">
        {t("Aller au contenu", "انتقل إلى المحتوى")}
      </a>
      <AtelierHeader
        ar={ar}
        t={t}
        name={name}
        data={data}
        pending={pending}
        screen={screen}
        items={allowed}
        href={href}
        setProperty={(property) =>
          router.push(path + "?p=" + encodeURIComponent(property))
        }
        toggleLocale={() => setAr(!ar)}
        onSearch={lead ? () => showShortcut("search") : undefined}
        onActivity={lead ? () => showShortcut("activity") : undefined}
        onSignOut={async () => {
          const response = await fetch("/api/auth/sign-out", {
            method: "POST",
          }).catch(() => null);
          if (response?.ok) reloadWorkspace();
          else setToast(t("Connexion indisponible.", "الاتصال غير متاح."));
        }}
      />
      {lead && (screen === "today" || data.rooms.length > 0) && (
        <PropertyAtlas
          key={data.property.id + screen}
          data={data}
          ar={ar}
          t={t}
          href={href}
          secondary={screen !== "today"}
          ready={counts(data.rooms)[0].count}
          arrivals={
            data.rooms.filter(
              (r) =>
                r.arrival && data.localDates[r.arrival]?.startsWith(data.day),
            ).length
          }
        />
      )}
      <main id="main" tabIndex={-1} className={"content screen-" + screen}>
        {page}
      </main>
      {toast && (
        <div className="toast" role="status">
          <CheckCircle2 size={19} />
          {toast}
          <button
            type="button"
            className="icon-button"
            aria-label={t("Fermer", "إغلاق")}
            onClick={() => setToast("")}
          >
            <X size={15} />
          </button>
        </div>
      )}
      {shortcut === "assign" && (
        <Modal
          title={t("Assigner un ménage", "تعيين مهمة تنظيف")}
          close={() => setShortcut(null)}
        >
          <AssignForm {...views} done={() => setShortcut(null)} />
        </Modal>
      )}
      {shortcut === "issue" && (
        <Modal
          title={t("Signaler un incident", "الإبلاغ عن مشكلة")}
          close={() => setShortcut(null)}
        >
          <IssueForm
            {...views}
            done={(result) => {
              setShortcut(null);
              nav("maintenance", { ticket: result });
            }}
          />
        </Modal>
      )}
      {shortcut === "activity" && (
        <Modal
          title={t("Activité récente", "النشاط الأخير")}
          close={() => setShortcut(null)}
        >
          <Activity {...views} items={data.activity} />
        </Modal>
      )}
      {shortcut === "search" && (
        <Modal
          title={t("Rechercher une chambre", "البحث عن غرفة")}
          close={() => setShortcut(null)}
        >
          <label className="search-control">
            <Search size={18} />
            <input
              autoFocus
              type="search"
              placeholder={t(
                "Numéro, nom ou zone…",
                "الرقم أو الاسم أو المنطقة…",
              )}
              aria-label={t("Rechercher", "بحث")}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
          <div className="quick-results">
            {data.rooms
              .filter((r) =>
                [r.number, r.name, r.zone]
                  .join(" ")
                  .toLowerCase()
                  .includes(search.trim().toLowerCase()),
              )
              .slice(0, 8)
              .map((r) => (
                <button
                  className="quick-room"
                  key={r.id}
                  onClick={() => nav("rooms", { room: r.id })}
                >
                  <span>
                    <b>{r.number}</b> {r.name}
                  </span>
                  <RowArrow />
                </button>
              ))}
          </div>
        </Modal>
      )}
    </div>
  );
}

function Today({
  data,
  ar,
  t,
  nav,
  onAssign,
  onActivity,
}: Views & { onAssign: () => void; onActivity: () => void }) {
  const summarize = counts(data.rooms);
  const relevant = (room: RoomData) =>
    room.arrival && data.localDates[room.arrival]?.startsWith(data.day);
  const attention = data.rooms
    .filter((room) => room.readiness !== "READY")
    .sort(
      (a, b) =>
        Number(b.readiness === "BLOCKED") - Number(a.readiness === "BLOCKED") ||
        (a.arrival ?? "z").localeCompare(b.arrival ?? "z"),
    );
  const staff = data.staff.filter((staff) => staff.role === "HOUSEKEEPER");
  return (
    <>
      <PageHeading
        title={t("Aujourd’hui", "اليوم")}
        description={data.property.name + " · " + data.property.city}
        actions={
          <>
            <span className="date-pill">
              <CalendarDays size={16} />
              {dateLabel(data.day, ar)}
            </span>
            <button
              className="button primary"
              onClick={onAssign}
              disabled={!data.rooms.length || !staff.length}
            >
              <Plus size={19} />
              {t("Assigner un ménage", "تعيين مهمة تنظيف")}
            </button>
          </>
        }
      />
      <section className="readiness">
        <SectionTitle
          title={t("État des chambres", "حالة الغرف")}
          action={t("Toutes les chambres", "كل الغرف")}
          onAction={() => nav("rooms")}
        />
        {data.rooms.length ? (
          <div className="readiness-panel">
            <div className="readiness-bar" aria-hidden="true">
              {summarize
                .filter((m) => m.count)
                .map((m) => (
                  <span
                    key={m.id}
                    className={m.color}
                    style={{ flex: m.count }}
                  />
                ))}
            </div>
            <div className="metrics">
              {summarize.map(({ id, fr, ar: arabic, color, Icon, count }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => nav("rooms", { status: id })}
                  className="metric"
                >
                  <span className={"metric-icon " + color}>
                    <Icon size={20} />
                  </span>
                  <span>
                    <strong>{count}</strong>
                    <small>{t(fr, arabic)}</small>
                  </span>
                  <RowArrow />
                </button>
              ))}
            </div>
          </div>
        ) : (
          <Empty
            title={t("Aucune chambre", "لا توجد غرف")}
            description={t(
              "Créez vos chambres depuis les paramètres.",
              "أنشئ غرفك من الإعدادات.",
            )}
          />
        )}
      </section>
      <div className="today-columns">
        <section className="panel attention">
          <SectionTitle
            title={t("À traiter en priorité", "الأولوية اليوم")}
            description={t(
              "Blocages, inspections et prochaines arrivées",
              "العوائق والتفتيش ومواعيد الوصول القريبة",
            )}
            action={t("Voir tout", "عرض الكل")}
            onAction={() => nav("rooms", { status: "ATTENTION" })}
          />
          {attention.length ? (
            <div className="attention-rows">
              {attention.slice(0, 4).map((room) => {
                const block = room.tickets.find(
                  (ticket) => ticket.blocking && ticket.status !== "CLOSED",
                );
                return (
                  <button
                    key={room.id}
                    className="attention-row"
                    onClick={() => nav("rooms", { room: room.id })}
                  >
                    <RoomImage
                      photo={data.property.demo ? room.photo : null}
                      alt=""
                      sizes="48px"
                    />
                    <span className="room-cell">
                      <strong>{room.name}</strong>
                      <small>
                        {room.number} <span>·</span> {block?.title ?? room.zone}
                      </small>
                    </span>
                    <Badge code={room.readiness ?? "TODO"} ar={ar} />
                    <span className="attention-time">
                      <Clock3 size={14} />
                      {timeLabel(
                        relevant(room) ? room.arrival : null,
                        data,
                        ar,
                      )}
                    </span>
                    <RowArrow />
                  </button>
                );
              })}
            </div>
          ) : (
            <Empty title={t("Tout est à jour", "كل شيء محدّث")} />
          )}
        </section>
        <section className="panel staff-panel">
          <SectionTitle
            title={t("Équipe ménage", "فريق التنظيف")}
            description={t("Affectations en cours", "المهام الحالية")}
          />
          {staff.length ? (
            <div className="staff-rows">
              {staff.map((person, i) => {
                const tasks = data.rooms.filter(
                  (room) => room.tasks[0]?.assigneeId === person.id,
                );
                const active = tasks.filter(
                  (room) => room.tasks[0].status !== "APPROVED",
                ).length;
                return (
                  <button
                    key={person.id}
                    className="staff-row"
                    onClick={() => nav("rooms", { assignee: person.id })}
                  >
                    <Avatar name={person.name} tone={i + 1} />
                    <span>
                      <strong>{person.name}</strong>
                      <small>
                        {tasks.length} {t("ch. attribuées", "غرف معيّنة")}
                      </small>
                    </span>
                    <span className="staff-count">
                      {active} {t("à faire", "مفتوحة")}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="muted section-empty">
              {t(
                "Aucune personne affectée à cet établissement.",
                "لا يوجد موظفون معيّنون في هذه المنشأة.",
              )}
            </p>
          )}
          <button
            type="button"
            className="text-button staff-all"
            onClick={() => nav("rooms", { status: "CLEANING" })}
          >
            {t("Voir les affectations", "عرض التعيينات")}{" "}
            <ArrowRight size={16} className="directional" />
          </button>
        </section>
      </div>
      <section className="panel recent-panel">
        <SectionTitle
          title={t("Activité récente", "النشاط الأخير")}
          action={t("Voir l’activité", "عرض النشاط")}
          onAction={onActivity}
        />
        <Activity data={data} ar={ar} t={t} items={data.activity.slice(0, 4)} />
      </section>
    </>
  );
}

function Report({ data, t, ar, nav }: Views) {
  const today = data.activity;
  return (
    <>
      <PageHeading
        title={t("Rapport quotidien", "التقرير اليومي")}
        description={data.property.name + " · " + dateLabel(data.day, ar)}
        actions={
          <>
            <button className="button" onClick={() => window.print()}>
              <Printer size={16} />
              {t("Imprimer", "طباعة")}
            </button>
            <a
              className="button primary"
              href={
                "/api/properties/" +
                data.property.id +
                "/report?lang=" +
                (ar ? "ar" : "fr")
              }
            >
              <ArrowDownToLine size={17} />
              {t("Exporter CSV", "تصدير CSV")}
            </a>
          </>
        }
      />
      <div className="report-summary">
        {counts(data.rooms).map(({ id, fr, ar: arabic, count }) => (
          <button key={id} onClick={() => nav("rooms", { status: id })}>
            <strong>{count}</strong>
            {t(fr, arabic)}
          </button>
        ))}
      </div>
      <section className="panel">
        <SectionTitle title={t("Registre des chambres", "سجل الغرف")} />
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                {[
                  t("Chambre", "الغرفة"),
                  t("Disponibilité", "الجاهزية"),
                  t("Occupation", "الإشغال"),
                  t("Arrivée", "الوصول"),
                  t("Départ", "المغادرة"),
                ].map((x) => (
                  <th key={x}>{x}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.rooms.map((room) => (
                <tr key={room.id}>
                  <td>
                    <button
                      className="text-button"
                      onClick={() => nav("rooms", { room: room.id })}
                    >
                      {room.number} · {room.name}
                    </button>
                  </td>
                  <td>
                    <Badge code={room.readiness ?? "TODO"} ar={ar} />
                  </td>
                  <td>{statusName(room.occupancy, ar)}</td>
                  <td>{timeLabel(room.arrival, data, ar)}</td>
                  <td>{timeLabel(room.departure, data, ar)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="panel recent-panel">
        <SectionTitle title={t("Journal du jour", "سجل اليوم")} />
        <Activity data={data} ar={ar} t={t} items={today} />
      </section>
    </>
  );
}
