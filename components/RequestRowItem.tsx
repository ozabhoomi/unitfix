"use client";

import { PriorityBadge, StatusBadge } from "./Badges";
import { formatDate, formatMoney } from "@/lib/client";
import type { RequestRow } from "@/lib/types";

const MARKER: Record<string, string> = {
  Open: "bg-amber",
  Scheduled: "bg-info",
  Completed: "bg-good",
};

export function RequestRowItem({
  request,
  from,
}: {
  request: RequestRow;
  from: string;
}) {
  const cost = formatMoney(request.cost);
  return (
    <li className="border-b border-line last:border-0">
      <a
        href={`/requests/${request.id}?from=${encodeURIComponent(from)}`}
        className="flex items-center gap-3 px-3 py-2.5 text-sm transition-colors hover:bg-canvas"
      >
        <span
          aria-hidden
          className={"h-2 w-2 shrink-0 rounded-full " + (MARKER[request.status] ?? "bg-muted")}
        />
        <span
          className={
            "h-8 w-1 shrink-0 rounded-full " +
            (request.priority === "Urgent"
              ? "bg-danger"
              : request.priority === "Medium"
                ? "bg-amber-soft"
                : "bg-line")
          }
        />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{request.title}</span>
          <span className="block truncate text-xs text-muted">
            {request.unit?.property?.name ?? ""} · Unit {request.unit?.label} ·{" "}
            {request.category}
          </span>
        </span>
        <span className="hidden shrink-0 items-center gap-2 sm:flex">
          <PriorityBadge priority={request.priority} />
          <StatusBadge status={request.status} />
        </span>
        <span className="w-20 shrink-0 text-right text-xs text-muted">
          {cost ?? formatDate(request.createdAt)}
        </span>
      </a>
    </li>
  );
}
