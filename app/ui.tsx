"use client";
import { roomPhoto } from "@/lib/visit";
import { demoImages } from "@/lib/nour";
import { useRef, useState, useId, type ReactNode, type FormEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  BedDouble,
  ChevronRight,
  ImagePlus,
  X,
} from "lucide-react";
import { errorName, statusName } from "@/lib/i18n";

export type T = (fr: string, ar: string) => string;
export type Send = (
  input: Record<string, unknown>,
  files?: File[],
) => Promise<{ id?: string | null }>;
export const value = (data: FormData, key: string) =>
  String(data.get(key) ?? "");
export const selectedFiles = (data: FormData) =>
  data
    .getAll("photos")
    .filter((file): file is File => file instanceof File && file.size > 0);
export const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
export function reloadWorkspace(staff = false) {
  window.location.assign(new URL(staff ? "/?staff=1" : "/", window.location.origin).href);
}
export function setDocumentLanguage(ar: boolean) {
  document.documentElement.lang = ar ? "ar" : "fr";
  document.documentElement.dir = ar ? "rtl" : "ltr";
  document.cookie =
    "riadops-language=" +
    (ar ? "ar" : "fr") +
    "; Path=/; SameSite=Lax; Max-Age=31536000";
}

export function Mark({ size = 22 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M5 21V12c0-3.3 2.3-6 7-9 4.7 3 7 5.7 7 9v9M8.5 21v-8.2c0-2 1-3.5 3.5-5.4 2.5 1.9 3.5 3.4 3.5 5.4V21M3 21h18"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12 13v3"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Brand() {
  return (
    <div className="brand">
      <span className="brand-mark">
        <Mark />
      </span>
      <span>
        Riad<span className="brand-accent">Ops</span>
      </span>
    </div>
  );
}
export function Avatar({ name, tone = 0 }: { name: string; tone?: number }) {
  return (
    <span aria-hidden="true" className={"avatar avatar-" + (tone % 4)}>
      {initials(name)}
    </span>
  );
}
export function Badge({ code, ar }: { code: string; ar: boolean }) {
  return (
    <span className={"badge status-" + code.toLowerCase()}>
      <i />
      {statusName(code, ar)}
    </span>
  );
}
export function PageHeading({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="heading">
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {actions && <div className="actions">{actions}</div>}
    </div>
  );
}
export function SectionTitle({
  title,
  description,
  action,
  onAction,
}: {
  title: string;
  description?: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <div className="section-heading">
      <div>
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {action && (
        <button type="button" className="text-button" onClick={onAction}>
          {action}
          <ArrowUpRight size={15} className="directional" />
        </button>
      )}
    </div>
  );
}
export function Empty({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <div className="empty">
      <BedDouble size={26} />
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {children}
    </div>
  );
}
export function RoomImage({
  photo,
  alt,
  sizes,
  className,
}: {
  photo: string | null;
  alt: string;
  sizes: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <div className={"room-image " + (className ?? "")}>
      {photo && demoImages.has(photo) && !failed ? (
        <Image
          src={roomPhoto(photo)}
          fill
          sizes={sizes}
          alt={alt}
          onError={() => setFailed(true)}
        />
      ) : (
        <BedDouble size={30} aria-hidden="true" />
      )}
    </div>
  );
}

export function Photos({ items, t }: { items: { id: string }[]; t: T }) {
  return (
    items.length > 0 && (
      <div className="photos">
        {items.map((photo, i) => (
          <a
            key={photo.id}
            href={"/api/photos/" + photo.id}
            target="_blank"
            rel="noreferrer"
            aria-label={t("Ouvrir la photo ", "فتح الصورة ") + (i + 1)}
          >
            <Image
              unoptimized
              width={220}
              height={152}
              src={"/api/photos/" + photo.id}
              alt={t("Photo jointe ", "صورة مرفقة ") + (i + 1)}
            />
          </a>
        ))}
      </div>
    )
  );
}
export function PhotoField({ t }: { t: T }) {
  const [names, setNames] = useState("");
  return (
    <label className="photo-field">
      <ImagePlus size={20} />
      <span>
        {names || t("Ajouter des photos", "إرفاق صور")}
        <small>
          {t(
            "JPEG, PNG ou WebP · 3 photos, 5 Mo chacune",
            "JPEG أو PNG أو WebP · ٣ صور، ٥ ميغابايت لكل صورة",
          )}
        </small>
      </span>
      <input
        type="file"
        name="photos"
        accept="image/jpeg,image/png,image/webp"
        multiple
        onChange={(event) =>
          setNames(
            Array.from(event.target.files ?? [])
              .map((file) => file.name)
              .join(", "),
          )
        }
      />
    </label>
  );
}
export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const labelId = useId();
  function mount(node: HTMLDialogElement | null) {
    ref.current = node;
    if (node && !node.open) node.showModal();
  }
  return (
    <dialog
      ref={mount}
      className="dialog"
      aria-labelledby={labelId}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => {
        if (event.target === ref.current) {
          const r = ref.current.getBoundingClientRect();
          if (
            event.clientX < r.left ||
            event.clientX > r.right ||
            event.clientY < r.top ||
            event.clientY > r.bottom
          )
            close();
        }
      }}
    >
      <div className="dialog-header">
        <h2 id={labelId}>{title}</h2>
        <button
          type="button"
          className="icon-button"
          aria-label="Fermer / إغلاق"
          onClick={close}
        >
          <X size={20} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function FormBox({
  children,
  submit,
  label,
  t,
  ar,
  clear = false,
}: {
  children?: ReactNode;
  submit: (form: FormData, button?: string) => Promise<unknown>;
  label?: string;
  t: T;
  ar: boolean;
  clear?: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function run(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const target = (event.nativeEvent as SubmitEvent).submitter;
    const button =
      target instanceof HTMLButtonElement ? target.value : undefined;
    const payload = new FormData(form);
    setBusy(true);
    setError("");
    try {
      await submit(payload, button);
      if (clear) form.reset();
    } catch (response) {
      setError((response as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={run} className="form-box" aria-busy={busy}>
      <fieldset disabled={busy}>
        {children}
        {label && (
          <button className="button primary" type="submit">
            {busy ? t("Enregistrement…", "جارٍ الحفظ…") : label}
          </button>
        )}
      </fieldset>
      {error && (
        <p className="form-error" role="alert">
          {errorName(error, ar)}{" "}
          {error === "conflict" && (
            <button
              className="text-button"
              type="button"
              onClick={() => {
                router.refresh();
                setError("");
              }}
            >
              {t("Actualiser les données", "تحديث البيانات")}
            </button>
          )}
        </p>
      )}
    </form>
  );
}
export function RowArrow() {
  return <ChevronRight className="directional row-arrow" size={17} />;
}
