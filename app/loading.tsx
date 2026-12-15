export default function Loading() {
  return (
    <div
      className="loading-layout"
      role="status"
      aria-label="Chargement / جارٍ التحميل"
    >
      <div className="skeleton skeleton-top loading-header" />
      <div>
        <div className="skeleton skeleton-hero" />
        <div className="skeleton skeleton-metrics" />
        <div className="skeleton skeleton-content" />
      </div>
    </div>
  );
}
