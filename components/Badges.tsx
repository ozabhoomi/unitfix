const STATUS_STYLES: Record<string, string> = {
  Open: "bg-amber-soft text-amber",
  Scheduled: "bg-info-soft text-info",
  Completed: "bg-good-soft text-good",
};

const PRIORITY_STYLES: Record<string, string> = {
  Low: "bg-canvas text-muted border border-line",
  Medium: "bg-amber-soft text-amber",
  Urgent: "bg-danger-soft text-danger",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={
        "rounded-full px-2 py-0.5 text-xs font-medium " +
        (STATUS_STYLES[status] ?? "bg-canvas text-muted")
      }
    >
      {status}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: string }) {
  return (
    <span
      className={
        "rounded-full px-2 py-0.5 text-xs font-medium " +
        (PRIORITY_STYLES[priority] ?? "bg-canvas text-muted")
      }
    >
      {priority}
    </span>
  );
}
