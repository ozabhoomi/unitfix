import { formatDate, formatMoney } from "@/lib/client";
import type { RequestRow } from "@/lib/types";

export function PriorityTag({ priority }: { priority: string }) {
  if (priority === "Urgent") {
    return (
      <span className="shrink-0 rounded-full bg-danger-soft px-2 py-0.5 text-xs font-medium text-danger">
        Urgent
      </span>
    );
  }
  return (
    <span className="shrink-0 rounded-full border border-line px-2 py-0.5 text-xs text-muted">
      {priority}
    </span>
  );
}

export function BoardCard({
  request,
  from,
  showPriority = true,
}: {
  request: RequestRow;
  from: string;
  showPriority?: boolean;
}) {
  const cost = formatMoney(request.cost);
  return (
    <a
      href={`/requests/${request.id}?from=${encodeURIComponent(from)}`}
      className="block rounded-lg border border-line bg-surface p-3 transition-colors hover:border-accent"
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-sm font-medium leading-snug">
          {request.title}
        </span>
        {showPriority && <PriorityTag priority={request.priority} />}
      </div>
      <p className="mt-1 truncate text-xs text-muted">
        {request.unit?.property?.name} · Unit {request.unit?.label}
      </p>
      {(request.vendorName || cost) && (
        <p className="mt-1 truncate text-xs text-muted">
          {request.vendorName ? `Vendor: ${request.vendorName}` : ""}
          {request.vendorName && cost ? " · " : ""}
          {cost ?? ""}
        </p>
      )}
      {!request.vendorName && !cost && (
        <p className="mt-1 text-xs text-muted">
          Created {formatDate(request.createdAt)}
        </p>
      )}
    </a>
  );
}
