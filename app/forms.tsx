"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, ClipboardList, Plus, Settings2, Users } from "lucide-react";
import type { RoomData } from "@/lib/workspace";
import { statusName } from "@/lib/i18n";
import type { Views } from "./office";
import {
  Empty,
  FormBox,
  Modal,
  PageHeading,
  PhotoField,
  SectionTitle,
  selectedFiles,
  value,
} from "./ui";

export function AssignForm({
  data,
  t,
  ar,
  send,
  room,
  done,
}: Views & { room?: RoomData; done: () => void }) {
  const available = data.rooms.filter(
    (item) => !["IN_PROGRESS", "INSPECTION"].includes(item.tasks[0]?.status),
  );
  const staff = data.staff.filter((member) => member.role === "HOUSEKEEPER");
  if (
    !available.length ||
    !staff.length ||
    (room && !available.some((item) => item.id === room.id))
  )
    return (
      <Empty
        title={t("Affectation indisponible", "التعيين غير متاح")}
        description={t(
          "Il faut une chambre disponible et un membre de l’équipe ménage.",
          "يلزم وجود غرفة متاحة وعضو من فريق التنظيف.",
        )}
      />
    );
  return (
    <FormBox
      t={t}
      ar={ar}
      label={t("Confirmer l’affectation", "تأكيد التعيين")}
      submit={async (form) => {
        const target =
          room ?? available.find((item) => item.id === value(form, "room"));
        if (!target) throw new Error("invalid");
        await send({
          action: "assign",
          roomId: target.id,
          version: target.version,
          assignee: value(form, "assignee"),
        });
        done();
      }}
    >
      {room ? (
        <p className="muted">
          {room.number} · {room.name}
        </p>
      ) : (
        <label>
          {t("Chambre", "الغرفة")}
          <select name="room" required>
            <option value="">{t("Choisir une chambre", "اختر غرفة")}</option>
            {available.map((item) => (
              <option key={item.id} value={item.id}>
                {item.number} · {item.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <label>
        {t("Attribuer à", "التعيين إلى")}
        <select
          name="assignee"
          defaultValue={room?.tasks[0]?.assigneeId ?? ""}
          required
        >
          <option value="">{t("Choisir une personne", "اختر شخصاً")}</option>
          {staff.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      </label>
    </FormBox>
  );
}
export function IssueForm({
  data,
  t,
  ar,
  send,
  room,
  done,
}: Views & { room?: RoomData; done: (id: string) => void }) {
  const request = useRef("");
  if (!room && !data.rooms.length)
    return <Empty title={t("Aucune chambre", "لا توجد غرف")} />;
  return (
    <FormBox
      t={t}
      ar={ar}
      label={t("Créer le ticket", "إنشاء البلاغ")}
      submit={async (form) => {
        request.current ||= crypto.randomUUID();
        const result = await send(
          {
            action: "issue",
            requestId: request.current,
            roomId: room?.id || value(form, "room"),
            title: value(form, "title"),
            description: value(form, "description"),
            priority: value(form, "priority"),
            blocking: form.has("blocking"),
            assignee: value(form, "assignee") || undefined,
          },
          selectedFiles(form),
        );
        if (result.id) done(result.id);
      }}
    >
      {!room && (
        <label>
          {t("Chambre", "الغرفة")}
          <select name="room" required>
            <option value="">{t("Choisir une chambre", "اختر غرفة")}</option>
            {data.rooms.map((item) => (
              <option key={item.id} value={item.id}>
                {item.number} · {item.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <label>
        {t("Titre", "العنوان")}
        <input name="title" maxLength={120} required />
      </label>
      <label>
        {t("Description", "الوصف")}
        <textarea name="description" rows={3} maxLength={2000} required />
      </label>
      <Priority ar={ar} t={t} />
      <label className="checkbox-label">
        <input name="blocking" type="checkbox" />
        {t("Empêche la mise à disposition", "يمنع جاهزية الغرفة")}
      </label>
      {["OWNER", "MANAGER"].includes(data.role) && (
        <Technician data={data} t={t} />
      )}
      <PhotoField t={t} />
    </FormBox>
  );
}
export function Priority({
  ar,
  t,
  initial,
}: Pick<Views, "t" | "ar"> & { initial?: string }) {
  return (
    <label>
      {t("Priorité", "الأولوية")}
      <select name="priority" defaultValue={initial || "NORMAL"}>
        {["LOW", "NORMAL", "HIGH", "URGENT"].map((code) => (
          <option key={code} value={code}>
            {statusName(code, ar)}
          </option>
        ))}
      </select>
    </label>
  );
}
export function Technician({
  data,
  t,
  initial,
}: Pick<Views, "data" | "t"> & { initial?: string | null }) {
  return (
    <label>
      {t("Technicien", "الفني")}
      <select name="assignee" defaultValue={initial ?? ""}>
        <option value="">{t("Sans affectation", "غير معيّن")}</option>
        {data.staff
          .filter((item) => item.role === "TECHNICIAN")
          .map((item) => (
            <option value={item.id} key={item.id}>
              {item.name}
            </option>
          ))}
      </select>
    </label>
  );
}
export function Schedule({
  room,
  data,
  t,
  ar,
  send,
  done,
}: Views & { room: RoomData; done: () => void }) {
  const toLocal = (date: string | null) =>
    date ? (data.localDates[date] ?? "") : "";
  return (
    <FormBox
      t={t}
      ar={ar}
      label={t("Enregistrer les horaires", "حفظ المواعيد")}
      submit={async (form) => {
        await send({
          action: "schedule",
          roomId: room.id,
          version: room.version,
          occupancy: value(form, "occupancy"),
          arrival: value(form, "arrival"),
          departure: value(form, "departure"),
        });
        done();
      }}
    >
      <label>
        {t("Occupation", "الإشغال")}
        <select name="occupancy" defaultValue={room.occupancy}>
          {["VACANT", "OCCUPIED"].map((code) => (
            <option key={code} value={code}>
              {statusName(code, ar)}
            </option>
          ))}
        </select>
      </label>
      <label>
        {t("Arrivée prévue", "الوصول المتوقع")}
        <input
          dir="ltr"
          type="datetime-local"
          name="arrival"
          defaultValue={toLocal(room.arrival)}
        />
      </label>
      <label>
        {t("Départ prévu", "المغادرة المتوقعة")}
        <input
          dir="ltr"
          type="datetime-local"
          name="departure"
          defaultValue={toLocal(room.departure)}
        />
      </label>
      <p className="muted">{data.property.timezone}</p>
    </FormBox>
  );
}
export function RoomEditor({
  room,
  t,
  ar,
  send,
  done,
}: Views & { room?: RoomData; done: () => void }) {
  return (
    <FormBox
      t={t}
      ar={ar}
      label={t("Enregistrer la chambre", "حفظ الغرفة")}
      submit={async (form) => {
        const fields = Object.fromEntries(form);
        await send(
          room
            ? {
                ...fields,
                action: "roomEdit",
                roomId: room.id,
                version: room.version,
              }
            : { ...fields, action: "roomCreate" },
        );
        done();
      }}
    >
      <div className="two-fields">
        <label>
          {t("Numéro", "الرقم")}
          <input
            name="number"
            defaultValue={room?.number}
            maxLength={12}
            required
          />
        </label>
        <label>
          {t("Zone", "المنطقة")}
          <input
            name="zone"
            defaultValue={room?.zone}
            maxLength={100}
            required
          />
        </label>
      </div>
      <label>
        {t("Nom", "الاسم")}
        <input name="name" defaultValue={room?.name} maxLength={100} required />
      </label>
      <label>
        {t("Consignes de ménage", "تعليمات التنظيف")}
        <textarea
          name="instructions"
          defaultValue={room?.instructions}
          maxLength={2000}
          rows={3}
        />
      </label>
      <label>
        {t("Notes d’équipement", "ملاحظات التجهيزات")}
        <textarea
          name="equipment"
          defaultValue={room?.equipment}
          maxLength={2000}
          rows={3}
        />
      </label>
    </FormBox>
  );
}

export function Settings(props: Views & { setAr: (ar: boolean) => void }) {
  const { data, t, ar, send, setAr, nav } = props;
  const router = useRouter();
  const p = data.property;
  const owner = data.role === "OWNER";
  const [tab, setTab] = useState("property");
  const [dialog, setDialog] = useState("");
  const chosen = data.rooms.find((item) => item.id === dialog);
  const tabs = [
    { id: "property", label: t("Établissement", "المنشأة"), Icon: Building2 },
    {
      id: "rooms",
      label: t("Chambres et zones", "الغرف والمناطق"),
      Icon: Settings2,
    },
    { id: "team", label: t("Équipe et accès", "الفريق والوصول"), Icon: Users },
    {
      id: "template",
      label: t("Modèle de ménage", "قالب التنظيف"),
      Icon: ClipboardList,
    },
  ];
  return (
    <>
      <PageHeading
        title={t("Paramètres", "الإعدادات")}
        description={p.name + " · " + p.city}
      />
      <div className="settings-layout">
        <nav className="settings-tabs" aria-label={t("Rubriques", "الأقسام")}>
          {tabs.map(({ id, label, Icon }) => (
            <button
              type="button"
              key={id}
              aria-current={tab === id ? "true" : undefined}
              className={tab === id ? "active" : ""}
              onClick={() => setTab(id)}
            >
              <Icon size={18} />
              {label}
            </button>
          ))}
        </nav>
        <div className="settings-body panel">
          {tab === "property" && (
            <>
              <SectionTitle
                title={t("Informations générales", "المعلومات العامة")}
              />
              <FormBox
                t={t}
                ar={ar}
                label={t("Enregistrer les paramètres", "حفظ الإعدادات")}
                submit={async (form) => {
                  const language = value(form, "language");
                  await send({
                    ...Object.fromEntries(form),
                    action: "property",
                    name: owner ? value(form, "name") : p.name,
                    city: owner ? value(form, "city") : p.city,
                    timezone: owner ? value(form, "timezone") : p.timezone,
                  });
                  setAr(language === "ar");
                }}
              >
                <div className="two-fields">
                  <label>
                    {t("Nom du riad", "اسم الرياض")}
                    <input
                      name="name"
                      defaultValue={p.name}
                      readOnly={!owner}
                      required
                    />
                  </label>
                  <label>
                    {t("Ville", "المدينة")}
                    <input
                      name="city"
                      defaultValue={p.city}
                      readOnly={!owner}
                      required
                    />
                  </label>
                </div>
                <label>
                  {t("Fuseau horaire", "المنطقة الزمنية")}
                  <input
                    dir="ltr"
                    name="timezone"
                    defaultValue={p.timezone}
                    readOnly={!owner}
                    required
                  />
                </label>
                <div className="two-fields">
                  <label>
                    {t("Langue de l’établissement", "لغة المنشأة")}
                    <select name="language" defaultValue={p.language}>
                      <option value="fr">Français</option>
                      <option value="ar">العربية</option>
                    </select>
                  </label>
                  <label>
                    {t("Heure du récapitulatif", "موعد الملخص")}
                    <input
                      type="time"
                      name="summaryAt"
                      defaultValue={p.summaryAt ?? ""}
                    />
                    <small>
                      {t(
                        "Laisser vide pour désactiver l’e-mail.",
                        "اتركه فارغاً لتعطيل البريد.",
                      )}
                    </small>
                  </label>
                </div>
              </FormBox>
              {owner && (
                <div className="settings-extra">
                  <SectionTitle title={t("Organisation", "المؤسسة")} />
                  <FormBox
                    ar={ar}
                    t={t}
                    label={t("Enregistrer le nom", "حفظ الاسم")}
                    submit={(form) =>
                      send({
                        action: "organization",
                        name: value(form, "name"),
                      })
                    }
                  >
                    <label>
                      {t("Nom de l’organisation", "اسم المؤسسة")}
                      <input
                        name="name"
                        defaultValue={data.organizationName}
                        required
                      />
                    </label>
                  </FormBox>
                  <button
                    className="button"
                    onClick={() => setDialog("property")}
                  >
                    <Plus size={17} />
                    {t("Nouvel établissement", "إضافة منشأة")}
                  </button>
                </div>
              )}
            </>
          )}
          {tab === "rooms" && (
            <>
              <SectionTitle
                title={t("Chambres et zones", "الغرف والمناطق")}
                action={
                  owner ? t("Ajouter une chambre", "إضافة غرفة") : undefined
                }
                onAction={() => setDialog("new")}
              />
              {data.rooms.length ? (
                data.rooms.map((room) => (
                  <div className="setting-row" key={room.id}>
                    <span>
                      <strong>{room.name}</strong>
                      <small>
                        {room.number} · {room.zone}
                      </small>
                    </span>
                    <button
                      className="button"
                      onClick={() =>
                        owner
                          ? setDialog(room.id)
                          : nav("rooms", { room: room.id })
                      }
                    >
                      {owner ? t("Modifier", "تعديل") : t("Voir", "عرض")}
                    </button>
                  </div>
                ))
              ) : (
                <Empty
                  title={t("Créez votre première chambre", "أنشئ غرفتك الأولى")}
                  description={t(
                    "Ajoutez son numéro, son nom et sa zone pour démarrer.",
                    "أضف رقمها واسمها ومنطقتها للبدء.",
                  )}
                />
              )}
            </>
          )}
          {tab === "team" && (
            <>
              <SectionTitle
                title={t("Équipe et accès", "الفريق والوصول")}
                description={
                  owner
                    ? t(
                        "Gérez les comptes provisionnés et l’accès à cet établissement.",
                        "إدارة الحسابات المنشأة والوصول إلى هذه المنشأة.",
                      )
                    : undefined
                }
              />
              {owner &&
                data.members
                  .filter((member) => member.role !== "OWNER")
                  .map((member) => (
                    <div className="team-setting" key={member.user.id}>
                      <strong>{member.user.name}</strong>
                      <small>{member.user.email}</small>
                      <FormBox
                        t={t}
                        ar={ar}
                        label={t("Enregistrer l’accès", "حفظ الوصول")}
                        submit={(form) =>
                          send({
                            action: "member",
                            userId: member.user.id,
                            role: value(form, "role"),
                            grant: form.has("grant"),
                          })
                        }
                      >
                        <label>
                          {t("Rôle", "الدور")}
                          <select name="role" defaultValue={member.role}>
                            {["MANAGER", "HOUSEKEEPER", "TECHNICIAN"].map(
                              (role) => (
                                <option key={role} value={role}>
                                  {statusName(role, ar)}
                                </option>
                              ),
                            )}
                          </select>
                        </label>
                        <label className="checkbox-label">
                          <input
                            type="checkbox"
                            name="grant"
                            defaultChecked={data.staff.some(
                              (item) => item.id === member.user.id,
                            )}
                          />
                          {t("Accès à cet établissement", "الوصول إلى المنشأة")}
                        </label>
                      </FormBox>
                    </div>
                  ))}
              {!owner &&
                data.staff.map((item) => (
                  <div className="setting-row" key={item.id}>
                    <strong>{item.name}</strong>
                    {statusName(item.role ?? "", ar)}
                  </div>
                ))}
              {(owner ? data.members.length <= 1 : !data.staff.length) && (
                <Empty
                  title={t("Aucun membre affecté", "لا يوجد أعضاء معيّنون")}
                  description={t(
                    "Un administrateur local peut créer des comptes d’équipe.",
                    "يمكن للمسؤول المحلي إنشاء حسابات الفريق.",
                  )}
                />
              )}
            </>
          )}
          {tab === "template" && (
            <>
              <SectionTitle
                title={t("Liste de contrôle du ménage", "قائمة التحقق للتنظيف")}
                description={t(
                  "Une étape par ligne, dans le même ordre pour les deux langues.",
                  "خطوة واحدة في كل سطر، وبالترتيب نفسه في اللغتين.",
                )}
              />
              <FormBox
                t={t}
                ar={ar}
                label={t("Enregistrer le modèle", "حفظ القالب")}
                submit={(form) => {
                  const lines = (key: string) =>
                    value(form, key)
                      .split(/\r?\n/)
                      .map((line) => line.trim())
                      .filter(Boolean);
                  return send({
                    action: "template",
                    checklist: lines("fr"),
                    checklistAr: lines("ar"),
                  });
                }}
              >
                <div className="two-fields">
                  <label>
                    Français
                    <textarea
                      name="fr"
                      lang="fr"
                      dir="ltr"
                      defaultValue={p.checklist.join("\n")}
                      rows={8}
                      required
                    />
                  </label>
                  <label>
                    العربية
                    <textarea
                      name="ar"
                      lang="ar"
                      dir="rtl"
                      defaultValue={p.checklistAr.join("\n")}
                      rows={8}
                      required
                    />
                  </label>
                </div>
              </FormBox>
            </>
          )}
        </div>
      </div>
      {(dialog === "new" || chosen) && (
        <Modal
          title={
            chosen
              ? t("Modifier la chambre", "تعديل الغرفة")
              : t("Nouvelle chambre", "غرفة جديدة")
          }
          close={() => setDialog("")}
        >
          <RoomEditor {...props} room={chosen} done={() => setDialog("")} />
          {chosen && (
            <button
              className="button danger"
              onClick={() => setDialog("archive:" + chosen.id)}
            >
              {t("Archiver la chambre", "أرشفة الغرفة")}
            </button>
          )}
        </Modal>
      )}
      {dialog.startsWith("archive:") && (
        <Modal
          title={t("Archiver cette chambre ?", "هل تريد أرشفة هذه الغرفة؟")}
          close={() => setDialog("")}
        >
          <p className="muted">
            {t(
              "La chambre disparaîtra du tableau. Son historique sera conservé.",
              "ستختفي الغرفة من اللوحة وسيُحتفظ بسجلها.",
            )}
          </p>
          <FormBox
            t={t}
            ar={ar}
            label={t("Confirmer l’archivage", "تأكيد الأرشفة")}
            submit={async () => {
              const room = data.rooms.find((x) => x.id === dialog.slice(8));
              if (!room) throw new Error("notFound");
              await send({
                action: "archive",
                roomId: room.id,
                version: room.version,
              });
              setDialog("");
            }}
          />
        </Modal>
      )}
      {dialog === "property" && (
        <Modal
          title={t("Nouvel établissement", "منشأة جديدة")}
          close={() => setDialog("")}
        >
          <FormBox
            t={t}
            ar={ar}
            label={t("Créer l’établissement", "إنشاء المنشأة")}
            submit={async (form) => {
              const result = await send({
                action: "propertyCreate",
                name: value(form, "name"),
                city: value(form, "city"),
              });
              if (result.id)
                router.push(
                  "/?p=" + encodeURIComponent(result.id) + "&view=settings",
                );
            }}
          >
            <label>
              {t("Nom", "الاسم")}
              <input name="name" maxLength={100} required />
            </label>
            <label>
              {t("Ville", "المدينة")}
              <input name="city" maxLength={100} required />
            </label>
          </FormBox>
        </Modal>
      )}
    </>
  );
}
