"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { EmptyState } from "@/components/EmptyState";
import { Notice } from "@/components/Notice";
import { Select } from "@/components/Fields";
import { PriorityTag } from "@/components/BoardCard";
import { apiFetch, formatDate, formatMoney } from "@/lib/client";
import { takeFlash } from "@/lib/flash";
import { CATEGORIES, PRIORITIES, STATUSES, type PropertyRow, type RequestRow } from "@/lib/types";

const BLANK = "";

const STATUS_DOT: Record<string, string> = {
  Open: "bg-amber",
  Scheduled: "bg-info",
  Completed: "bg-good",
};

export default function RequestsPage() {
  const [requests, setRequests] = useState<RequestRow[] | null>(null);
  const [properties, setProperties] = useState<PropertyRow[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [filters, setFilters] = useState({
    status: BLANK,
    category: BLANK,
    priority: BLANK,
    propertyId: BLANK,
  });

  const load = useCallback(
    async (current: typeof filters) => {
      const params = new URLSearchParams();
      if (current.status) params.set("status", current.status);
      if (current.category) params.set("category", current.category);
      if (current.priority) params.set("priority", current.priority);
      if (current.propertyId) params.set("propertyId", current.propertyId);
      const query = params.toString();
      const result = await apiFetch<{ requests: RequestRow[] }>(
        "GET",
        "/api/requests" + (query ? `?${query}` : "")
      );
      if (!result.ok) {
        setLoadError(result.error);
        return;
      }
      setLoadError(null);
      setRequests(result.data.requests);
    },
    []
  );

  useEffect(() => {
    Promise.resolve().then(async () => {
      const message = takeFlash();
      if (message) setNotice(message);
      const result = await apiFetch<{ properties: PropertyRow[] }>(
        "GET",
        "/api/properties"
      );
      if (!result.ok) {
        setLoadError(result.error);
        return;
      }
      setProperties(result.data.properties);
      await load({ status: BLANK, category: BLANK, priority: BLANK, propertyId: BLANK });
    });
  }, [load]);

  function changeFilter(key: keyof typeof filters, value: string) {
    const next = { ...filters, [key]: value };
    setFilters(next);
    load(next);
  }

  const hasFilters =
    filters.status !== BLANK ||
    filters.category !== BLANK ||
    filters.priority !== BLANK ||
    filters.propertyId !== BLANK;

  return (
    <div className="space-y-6">
      <div className="border-b border-line pb-6">
        <h1 className="text-3xl font-bold tracking-tight">Requests</h1>
        <p className="mt-1 text-sm text-muted">
          All maintenance requests across your properties, newest first.
        </p>
      </div>

      {notice && (
        <Notice kind="success" onDismiss={() => setNotice(null)}>
          {notice}
        </Notice>
      )}

      {loadError && (
        <Notice kind="error" onDismiss={() => setLoadError(null)}>
          {loadError}
        </Notice>
      )}

      <form
        className="grid gap-3 rounded-xl border border-line bg-surface p-4 sm:grid-cols-2 lg:grid-cols-5"
        aria-label="Filter requests"
      >
        <Select
          id="filter-property"
          label="Property"
          value={filters.propertyId}
          onChange={(value) => changeFilter("propertyId", value)}
          options={properties.map((p) => p.id)}
          optionLabels={properties.map((p) => p.name)}
          includeBlank="All properties"
          error={undefined}
        />
        <Select
          id="filter-status"
          label="Status"
          value={filters.status}
          onChange={(value) => changeFilter("status", value)}
          options={STATUSES}
          includeBlank="All statuses"
        />
        <Select
          id="filter-category"
          label="Category"
          value={filters.category}
          onChange={(value) => changeFilter("category", value)}
          options={CATEGORIES}
          includeBlank="All categories"
        />
        <Select
          id="filter-priority"
          label="Priority"
          value={filters.priority}
          onChange={(value) => changeFilter("priority", value)}
          options={PRIORITIES}
          includeBlank="All priorities"
        />
        <div className="flex items-end">
          <button
            type="button"
            disabled={!hasFilters}
            onClick={() => {
              const cleared = { status: BLANK, category: BLANK, priority: BLANK, propertyId: BLANK };
              setFilters(cleared);
              load(cleared);
            }}
            className="w-full rounded-lg border border-line px-4 py-2 text-sm font-medium text-muted hover:bg-canvas disabled:opacity-40"
          >
            Clear filters
          </button>
        </div>
      </form>

      {requests === null ? (
        <p className="text-sm text-muted">Loading…</p>
      ) : requests.length === 0 ? (
        hasFilters ? (
          <EmptyState
            title="No requests match these filters"
            hint="Try widening or clearing the filters above."
          />
        ) : (
          <EmptyState
            title="No maintenance requests yet"
            hint="Open a property, pick a unit, and log your first request."
            linkHref="/properties"
            linkLabel="Go to properties"
          />
        )
      ) : (
        <div className="overflow-x-auto rounded-xl border border-line bg-surface">
          <table className="w-full min-w-3xl text-sm">
            <thead>
              <tr className="border-b border-line bg-canvas text-left text-xs text-muted">
                <th scope="col" className="px-4 py-2.5 font-medium">Request</th>
                <th scope="col" className="hidden px-4 py-2.5 font-medium md:table-cell">
                  Property · Unit
                </th>
                <th scope="col" className="px-4 py-2.5 font-medium">Priority</th>
                <th scope="col" className="px-4 py-2.5 font-medium">Status</th>
                <th scope="col" className="hidden px-4 py-2.5 font-medium lg:table-cell">
                  Vendor
                </th>
                <th scope="col" className="px-4 py-2.5 text-right font-medium">Cost</th>
                <th scope="col" className="hidden px-4 py-2.5 font-medium sm:table-cell">
                  Created
                </th>
              </tr>
            </thead>
            <tbody>
              {requests.map((request) => (
                <tr key={request.id} className="border-b border-line last:border-0 hover:bg-canvas">
                  <td className="px-4 py-2.5">
                    <Link
                      href={`/requests/${request.id}?from=/requests`}
                      className="font-medium text-accent-deep hover:underline"
                    >
                      {request.title}
                    </Link>
                    <span className="block text-xs text-muted md:hidden">
                      {request.unit?.property?.name} · Unit {request.unit?.label}
                    </span>
                  </td>
                  <td className="hidden px-4 py-2.5 text-xs text-muted md:table-cell">
                    {request.unit?.property?.name} · Unit {request.unit?.label}
                  </td>
                  <td className="px-4 py-2.5">
                    <PriorityTag priority={request.priority} />
                  </td>
                  <td className="px-4 py-2.5">
                    <span className="flex items-center gap-1.5 text-xs font-medium">
                      <span
                        aria-hidden
                        className={"h-2 w-2 rounded-full " + (STATUS_DOT[request.status] ?? "bg-muted")}
                      />
                      {request.status}
                    </span>
                  </td>
                  <td className="hidden px-4 py-2.5 text-xs text-muted lg:table-cell">
                    {request.vendorName ?? "—"}
                  </td>
                  <td className="px-4 py-2.5 text-right font-medium">
                    {formatMoney(request.cost) ?? "—"}
                  </td>
                  <td className="hidden px-4 py-2.5 text-xs text-muted sm:table-cell">
                    {formatDate(request.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
