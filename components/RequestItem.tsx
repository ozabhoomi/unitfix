import Link from "next/link";
import { PriorityTag } from "./BoardCard";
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
    <li className="border-b border-line last:border-0">
      <a
        href={detailHref}
        className="flex items-center gap-3 px-3 py-2.5 text-sm transition-colors hover:bg-canvas"
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{request.title}</span>
          <span className="block truncate text-xs text-muted">
            {request.category}
            {showUnit && request.unit && (
              <>
                {" · "}
                {request.unit.property?.name} · Unit {request.unit.label}
              </>
            )}
            {request.vendorName ? ` · Vendor: ${request.vendorName}` : ""}
          </span>
        </span>
        <span className="w-20 shrink-0 text-right text-xs font-medium">
          {cost ?? formatDate(request.createdAt)}
        </span>
        <PriorityTag priority={request.priority} />
      </a>
    </li>
  );
}
