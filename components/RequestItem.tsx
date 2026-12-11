import Link from "next/link";
import { PriorityBadge, StatusBadge } from "./Badges";
import { formatDate, formatMoney } from "@/lib/client";
import type { RequestRow } from "@/lib/types";

export function RequestItem({
  request,
  showUnit = true,
  from,
}: {
  request: RequestRow;
  showUnit?: boolean;
  from?: string;
}) {
  const cost = formatMoney(request.cost);
  const detailHref =
    "/requests/" + request.id + (from ? `?from=${encodeURIComponent(from)}` : "");
  return (
    <li className="rounded-lg border border-line bg-surface px-4 py-3">
      <div className="flex flex-wrap items-center gap-2">
        <p className="font-medium">
          <Link
            href={detailHref}
            className="text-accent-deep hover:underline"
          >
            {request.title}
          </Link>
        </p>
        <StatusBadge status={request.status} />
        <PriorityBadge priority={request.priority} />
      </div>
      {request.description && (
        <p className="mt-1 text-sm text-muted">{request.description}</p>
      )}
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        <span>{request.category}</span>
        {showUnit && request.unit && (
          <span>
            {request.unit.property?.name ?? ""} · Unit {request.unit.label}
          </span>
        )}
        {request.vendorName && <span>Vendor: {request.vendorName}</span>}
        {cost && <span className="font-medium text-ink">{cost}</span>}
        <span>Created {formatDate(request.createdAt)}</span>
      </p>
    </li>
  );
}
