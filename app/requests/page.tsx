"use client";

import { useCallback, useEffect, useState } from "react";
import { EmptyState } from "@/components/EmptyState";
import { Notice } from "@/components/Notice";
import { Select } from "@/components/Fields";
import { RequestItem } from "@/components/RequestItem";
import { apiFetch } from "@/lib/client";
import { takeFlash } from "@/lib/flash";
import { CATEGORIES, PRIORITIES, STATUSES, type PropertyRow, type RequestRow } from "@/lib/types";

const BLANK = "";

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
      <div>
        <h1 className="text-2xl font-semibold">Requests</h1>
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
            className="w-full rounded-full border border-line px-4 py-2 text-sm font-medium text-muted hover:bg-canvas disabled:opacity-40"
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
        <ul className="space-y-2">
          {requests.map((request) => (
            <RequestItem key={request.id} request={request} from="/requests" />
          ))}
        </ul>
      )}
    </div>
  );
}
