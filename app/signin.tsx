"use client";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowRight, Box, Eye, EyeOff, Globe2 } from "lucide-react";
import { errorName } from "@/lib/i18n";
import { Brand, reloadWorkspace, setDocumentLanguage } from "./ui";
import { RoomStage } from "./room-stage";
import { BuildingStage } from "./building-stage";
import "./panorama.css";
const previewRooms: never[] = [];

export function SignIn({
  demo,
  initialAr,
  noProperty,
  denied,
}: {
  demo: boolean;
  initialAr: boolean;
  noProperty?: boolean;
  denied?: boolean;
}) {
  const [inside, setInside] = useState(false);
  const [ar, setAr] = useState(initialAr);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [visible, setVisible] = useState(false);
  const t = (fr: string, arabic: string) => (ar ? arabic : fr);
  useEffect(() => setDocumentLanguage(ar), [ar]);
  async function submit(event?: FormEvent<HTMLFormElement>, trial = false) {
    event?.preventDefault();
    if (pending) return;
    setPending(true);
    setError("");
    try {
      const details = event
        ? Object.fromEntries(new FormData(event.currentTarget))
        : undefined;
      const response = await fetch(
        trial ? "/api/demo" : "/api/auth/sign-in/email",
        {
          method: "POST",
          headers: details ? { "Content-Type": "application/json" } : undefined,
          body: details ? JSON.stringify(details) : undefined,
        },
      );
      if (!response.ok) {
        setError(
          trial ? ((await response.json()).error ?? "signIn") : "signIn",
        );
        return;
      }
      reloadWorkspace();
    } catch {
      setError("network");
    } finally {
      setPending(false);
    }
  }
  return (
    <main className="welcome welcome-studio" dir={ar ? "rtl" : "ltr"}>
      <section
        className="welcome-studio-visual entrance"
        data-inside={inside}
        aria-labelledby="welcome-atlas"
      >
        <div className="welcome-studio-head">
          <span>
            <Box size={16} />
            {t("Maquette interactive", "مجسّم تفاعلي")}
          </span>
          <h1 id="welcome-atlas">
            {t("Le riad", "الرياض")} <em>{t("en volume.", "مجسّماً.")}</em>
          </h1>
        </div>
        <div className="welcome-studio-model">
          {inside ? (
            <RoomStage
              ar={ar}
              variant="suite-rose"
              label={t("Chambre d’illustration", "غرفة توضيحية")}
            />
          ) : (
            <BuildingStage
              ar={ar}
              rooms={previewRooms}
              onSelect={() => setInside(true)}
              onLevel={() => setInside(true)}
            />
          )}
        </div>
        <button
          type="button"
          className="preview-switch"
          onClick={() => setInside(!inside)}
        >
          <Box size={16} />
          {inside
            ? t("Retour au riad", "العودة للرياض")
            : t("Visiter la chambre", "زيارة الغرفة")}
        </button>
      </section>
      <section className="welcome-form">
        <button
          className="button quiet language"
          type="button"
          onClick={() => setAr(!ar)}
        >
          <Globe2 size={17} />
          {ar ? "Français" : "العربية"}
        </button>
        <div className="welcome-fields">
          <Brand />
          <h2>
            {noProperty
              ? t("Bienvenue dans RiadOps", "مرحباً بك في RiadOps")
              : denied
                ? t("Accès restreint", "وصول مقيّد")
                : t("Bienvenue chez vous.", "أهلاً بعودتك.")}
          </h2>
          {noProperty || denied ? (
            <>
              <p>
                {noProperty
                  ? t(
                      "Votre compte est prêt. Demandez au propriétaire de vous donner accès à un établissement.",
                      "حسابك جاهز. اطلب من المالك منحك وصولاً إلى منشأة.",
                    )
                  : errorName("permission", ar)}
              </p>
              {denied && (
                <Link href="/" className="button">
                  {t("Retour à l’accueil", "العودة للرئيسية")}
                </Link>
              )}
              <button
                className="button quiet"
                onClick={async () => {
                  const response = await fetch("/api/auth/sign-out", {
                    method: "POST",
                  }).catch(() => null);
                  if (response?.ok) reloadWorkspace();
                  else setError("network");
                }}
              >
                {t("Se déconnecter", "تسجيل الخروج")}
              </button>
            </>
          ) : (
            <>
              <p>
                {t(
                  "Connectez-vous pour ouvrir votre espace de travail.",
                  "سجّل الدخول لفتح مساحة العمل الخاصة بك.",
                )}
              </p>
              <form onSubmit={submit}>
                <label>
                  {t("Adresse e-mail", "البريد الإلكتروني")}
                  <input
                    type="email"
                    name="email"
                    autoComplete="email"
                    placeholder="nom@riad.ma"
                    required
                    dir="ltr"
                  />
                </label>
                <label>
                  {t("Mot de passe", "كلمة المرور")}
                  <span className="password-field">
                    <input
                      type={visible ? "text" : "password"}
                      name="password"
                      autoComplete="current-password"
                      required
                      dir="ltr"
                    />
                    <button
                      className="icon-button"
                      type="button"
                      aria-label={t(
                        "Afficher ou masquer le mot de passe",
                        "إظهار أو إخفاء كلمة المرور",
                      )}
                      onClick={() => setVisible(!visible)}
                    >
                      {visible ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </span>
                </label>
                <button
                  type="submit"
                  className="button primary full"
                  disabled={pending}
                >
                  {pending
                    ? t("Connexion…", "جاري الدخول…")
                    : t("Se connecter", "تسجيل الدخول")}{" "}
                  <ArrowRight className="directional" size={17} />
                </button>
              </form>
              {demo && (
                <button
                  className="button full demo-login"
                  disabled={pending}
                  type="button"
                  onClick={() => void submit(undefined, true)}
                >
                  {t("Explorer la démo Riad Nour", "استكشاف عرض رياض نور")}{" "}
                  <ArrowRight className="directional" size={16} />
                </button>
              )}
            </>
          )}
          {error && (
            <p role="alert" className="form-error">
              {errorName(error, ar)}
            </p>
          )}
        </div>
        <footer>
          RiadOps <span>·</span> {t("Gestion hôtelière", "إدارة الضيافة")}
        </footer>
      </section>
    </main>
  );
}
