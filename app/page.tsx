"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { EmptyState } from "@/components/EmptyState";
import { RequestItem } from "@/components/RequestItem";
import { apiFetch, formatMoney } from "@/lib/client";
import type { PropertyRow, RequestRow } from "@/lib/types";

export default function DashboardPage() {
  const [properties, setProperties] = useState<PropertyRow[] | null>(null);
  const [requests, setRequests] = useState<RequestRow[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  async function load() {
    const [propertiesResult, requestsResult] = await Promise.all([
      apiFetch<{ properties: PropertyRow[] }>("GET", "/api/properties"),
      apiFetch<{ requests: RequestRow[] }>("GET", "/api/requests"),
    ]);
    if (!propertiesResult.ok) {
      setLoadError(propertiesResult.error);
      return;
    }
    if (!requestsResult.ok) {
      setLoadError(requestsResult.error);
      return;
    }
    setProperties(propertiesResult.data.properties);
    setRequests(requestsResult.data.requests);
  }

  useEffect(() => {
    Promise.resolve().then(load);
  }, []);

  if (loadError) {
    return <p role="alert" className="text-sm text-danger">{loadError}</p>;
  }

  if (requests === null || properties === null) {
    return <p className="text-sm text-muted">Loading…</p>;
  }

  const open = requests.filter((r) => r.status === "Open").length;
  const urgent = requests.filter(
    (r) => r.priority === "Urgent" && r.status !== "Completed"
  ).length;
  const scheduled = requests.filter((r) => r.status === "Scheduled").length;
  const spend = properties.reduce((sum, p) => sum + p.totalSpend, 0);
  const recent = requests.slice(0, 5);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <p className="mt-1 text-sm text-muted">
          Maintenance across {properties.length}{" "}
          {properties.length === 1 ? "property" : "properties"}.
        </p>
      </div>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Open requests" value={String(open)} tone="text-amber" />
        <StatCard label="Urgent (not done)" value={String(urgent)} tone="text-danger" />
        <StatCard label="Scheduled" value={String(scheduled)} tone="text-info" />
        <StatCard
          label="Total repair spend"
          value={formatMoney(spend) ?? "$0"}
          tone="text-accent-deep"
        />
      </dl>

      <section aria-labelledby="recent-requests">
        <div className="flex items-center justify-between">
          <h2 id="recent-requests" className="text-lg font-semibold">
            Recent requests
          </h2>
          <Link href="/requests" className="text-sm font-medium text-accent hover:text-accent-deep">
            View all
          </Link>
        </div>
        {recent.length === 0 ? (
          <div className="mt-3">
            <EmptyState
              title="No maintenance requests yet"
              hint={
                properties.length === 0
                  ? "Add your first property, then create a unit, then log a request for it."
                  : "Pick one of your units and log the first request for it."
              }
              linkHref="/properties"
              linkLabel="Go to properties"
            />
          </div>
        ) : (
          <ul className="mt-3 space-y-2">
            {recent.map((request) => (
              <RequestItem key={request.id} request={request} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function StatCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: string;
}) {
  return (
    <div className="rounded-xl border border-line bg-surface px-4 py-3">
      <dt className="text-xs font-medium text-muted">{label}</dt>
      <dd className={"mt-1 text-2xl font-semibold " + tone}>{value}</dd>
    </div>
  );
}
