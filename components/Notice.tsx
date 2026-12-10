export function Notice({
  kind,
  children,
  onDismiss,
}: {
  kind: "success" | "error";
  children: string;
  onDismiss?: () => void;
}) {
  const styles =
    kind === "success"
      ? "border-good/30 bg-good-soft text-good"
      : "border-danger/30 bg-danger-soft text-danger";
  return (
    <div
      role={kind === "success" ? "status" : "alert"}
      className={
        "flex items-start justify-between gap-4 rounded-lg border px-4 py-3 text-sm font-medium " +
        styles
      }
    >
      <p>{children}</p>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="shrink-0 rounded px-1 text-base leading-none opacity-70 hover:opacity-100"
          aria-label="Dismiss message"
        >
          ×
        </button>
      )}
    </div>
  );
}
