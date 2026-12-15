"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  const ar =
    typeof document !== "undefined" && document.documentElement.lang === "ar";
  return (
    <main className="error-page">
      <h1>
        {ar ? "تعذّر تحميل مساحة العمل" : "Espace de travail indisponible"}
      </h1>
      <p>
        {ar
          ? "تحقق من الاتصال وحاول مجدداً."
          : "Vérifiez la connexion puis réessayez."}
      </p>
      <button className="button primary" onClick={reset}>
        {ar ? "إعادة المحاولة" : "Réessayer"}
      </button>
    </main>
  );
}
