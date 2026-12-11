"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Notice } from "@/components/Notice";
import { Select, TextArea, TextInput } from "@/components/Fields";
import { RequestRowItem } from "@/components/RequestRowItem";
import { EmptyState } from "@/components/EmptyState";
import { apiFetch, formatMoney } from "@/lib/client";
import { takeFlash } from "@/lib/flash";
import {
  CATEGORIES,
  PRIORITIES,
  type PropertyRow,
  type RequestRow,
  type UnitRow,
} from "@/lib/types";

type Feedback = { kind: "success" | "error"; text: string } | null;

const EMPTY_QUICK_FORM = {
  unitId: "",
  title: "",
  description: "",
  category: "Plumbing",
  priority: "Medium",
};

export default function DashboardPage() {
  const [properties, setProperties] = useState<PropertyRow[] | null>(null);
  const [units, setUnits] = useState<UnitRow[] | null>(null);
  const [requests, setRequests] = useState<RequestRow[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [quickOpen, setQuickOpen] = useState(false);
  const [quickForm, setQuickForm] = useState(EMPTY_QUICK_FORM);

  const load = useCallback(async () => {
    const [propertiesResult, requestsResult, unitsResult] = await Promise.all([
      apiFetch<{ properties: PropertyRow[] }>("GET", "/api/properties"),
      apiFetch<{ requests: RequestRow[] }>("GET", "/api/requests"),
      apiFetch<{ units: UnitRow[] }>("GET", "/api/units"),
    ]);
    if (!propertiesResult.ok) {
      setLoadError(propertiesResult.error);
      return;
    }
    if (!requestsResult.ok) {
      setLoadError(requestsResult.error);
      return;
    }
    if (!unitsResult.ok) {
      setLoadError(unitsResult.error);
      return;
    }
    setLoadError(null);
    setProperties(propertiesResult.data.properties);
    setRequests(requestsResult.data.requests);
    setUnits(unitsResult.data.units);
  }, []);

  useEffect(() => {
    Promise.resolve().then(async () => {
      const message = takeFlash();
      if (message) setFeedback({ kind: "success", text: message });
      await load();
    });
  }, [load]);

  async function submitQuickRequest(event: React.FormEvent) {
    event.preventDefault();
    setFieldErrors({});
    const result = await apiFetch<{ request: RequestRow }>(
      "POST",
      "/api/requests",
      quickForm
    );
    if (!result.ok) {
      setFeedback({ kind: "error", text: result.error });
      setFieldErrors(result.fields ?? {});
      return;
    }
    setQuickOpen(false);
    setQuickForm(EMPTY_QUICK_FORM);
    setFeedback({
      kind: "success",
      text: `Request "${result.data.request.title}" created.`,
    });
    await load();
  }

  if (loadError) {
    return (
      <p role="alert" className="text-sm text-danger">
        {loadError}
      </p>
    );
  }

  if (!requests || !properties || !units) {
    return <p className="text-sm text-muted">Loading…</p>;
  }

  const open = requests.filter((r) => r.status === "Open");
  const scheduled = requests.filter((r) => r.status === "Scheduled");
  const completed = requests.filter((r) => r.status === "Completed");
  const urgent = open.filter((r) => r.priority === "Urgent");
  const attention = [
    ...open.sort((a, b) => b.priority.localeCompare(a.priority)),
  ];
  const spend = properties.reduce((sum, p) => sum + p.totalSpend, 0);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Dashboard</h1>
          <p className="mt-1 text-sm text-muted">
            {open.length + scheduled.length} active{" "}
            {open.length + scheduled.length === 1 ? "request" : "requests"} across{" "}
            {properties.length} {properties.length === 1 ? "property" : "properties"}.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setQuickOpen((value) => !value);
            setFeedback(null);
            setFieldErrors({});
          }}
          aria-expanded={quickOpen}
          className="rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-accent-deep"
        >
          {quickOpen ? "Cancel" : "+ New request"}
        </button>
      </div>

      {feedback && (
        <Notice kind={feedback.kind} onDismiss={() => setFeedback(null)}>
          {feedback.text}
        </Notice>
      )}

      {quickOpen && (
        <form
          onSubmit={submitQuickRequest}
          className="space-y-4 rounded-xl border border-line bg-surface p-5"
          aria-label="New maintenance request"
        >
          <h2 className="text-lg font-semibold">Log a new request</h2>
          <Select
            id="quick-unit"
            label="Unit"
            value={quickForm.unitId}
            onChange={(unitId) => setQuickForm((f) => ({ ...f, unitId }))}
            options={units.map((u) => u.id)}
            optionLabels={units.map(
              (u) => `${u.property?.name ?? ""} · Unit ${u.label}`
            )}
            includeBlank="Pick a unit…"
            error={fieldErrors.unitId}
          />
          <TextInput
            id="quick-title"
            label="Title"
            value={quickForm.title}
            onChange={(title) => setQuickForm((f) => ({ ...f, title }))}
            error={fieldErrors.title}
            placeholder="Kitchen faucet dripping"
          />
          <TextArea
            id="quick-description"
            label="Description (optional)"
            value={quickForm.description}
            onChange={(description) =>
              setQuickForm((f) => ({ ...f, description }))
            }
            error={fieldErrors.description}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              id="quick-category"
              label="Category"
              value={quickForm.category}
              onChange={(category) => setQuickForm((f) => ({ ...f, category }))}
              options={CATEGORIES}
              error={fieldErrors.category}
            />
            <Select
              id="quick-priority"
              label="Priority"
              value={quickForm.priority}
              onChange={(priority) => setQuickForm((f) => ({ ...f, priority }))}
              options={PRIORITIES}
              error={fieldErrors.priority}
            />
          </div>
          <button
            type="submit"
            className="rounded-full bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-deep"
          >
            Create request
          </button>
        </form>
      )}

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Open" value={String(open.length)} tone="text-amber" accent="border-l-amber" />
        <StatCard label="Urgent" value={String(urgent.length)} tone="text-danger" accent="border-l-danger" />
        <StatCard label="Scheduled" value={String(scheduled.length)} tone="text-info" accent="border-l-info" />
        <StatCard
          label="Repair spend"
          value={formatMoney(spend) ?? "$0"}
          tone="text-accent-deep"
          accent="border-l-accent"
        />
      </dl>

      {requests.length === 0 ? (
        <EmptyState
          title="No maintenance requests yet"
          hint={
            properties.length === 0
              ? "Add your first property, then create a unit, then log a request for it."
              : "Use the New request button above to log the first one."
          }
          linkHref="/properties"
          linkLabel="Go to properties"
        />
      ) : (
        <>
          {attention.length > 0 && (
            <section aria-labelledby="attention">
              <h2
                id="attention"
                className="flex items-center gap-2 text-lg font-semibold"
              >
                Needs attention
                {urgent.length > 0 && (
                  <span className="rounded-full bg-danger-soft px-2 py-0.5 text-xs font-medium text-danger">
                    {urgent.length} urgent
                  </span>
                )}
              </h2>
              <ul className="mt-3 overflow-hidden rounded-xl border border-line bg-surface">
                {attention.slice(0, 6).map((request) => (
                  <RequestRowItem key={request.id} request={request} from="/" />
                ))}
              </ul>
              {attention.length > 6 && (
                <p className="mt-2 text-xs text-muted">
                  And {attention.length - 6} more open —{" "}
                  <Link href="/requests" className="text-accent hover:underline">
                    view all
                  </Link>
                </p>
              )}
            </section>
          )}

          <section aria-labelledby="by-status">
            <h2 id="by-status" className="text-lg font-semibold">
              By status
            </h2>
            <div className="mt-3 grid gap-4 lg:grid-cols-3">
              <StatusGroup
                title="Open"
                count={open.length}
                requests={open.slice(0, 4)}
                from="/"
              />
              <StatusGroup
                title="Scheduled"
                count={scheduled.length}
                requests={scheduled.slice(0, 4)}
                from="/"
              />
              <StatusGroup
                title="Completed"
                count={completed.length}
                requests={completed.slice(0, 4)}
                from="/"
              />
            </div>
          </section>

          {properties.length > 0 && (
            <section aria-labelledby="spend">
              <h2 id="spend" className="text-lg font-semibold">
                Repair spend by property
              </h2>
              <div className="mt-3 overflow-hidden rounded-xl border border-line bg-surface">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-line text-left text-xs text-muted">
                      <th scope="col" className="px-4 py-2 font-medium">
                        Property
                      </th>
                      <th scope="col" className="px-4 py-2 text-right font-medium">
                        Units
                      </th>
                      <th scope="col" className="px-4 py-2 text-right font-medium">
                        Open
                      </th>
                      <th scope="col" className="px-4 py-2 text-right font-medium">
                        Spend
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {properties.map((property) => (
                      <tr key={property.id} className="border-b border-line last:border-0">
                        <td className="px-4 py-2.5">
                          <Link
                            href={`/properties/${property.id}`}
                            className="font-medium text-accent-deep hover:underline"
                          >
                            {property.name}
                          </Link>
                        </td>
                        <td className="px-4 py-2.5 text-right">{property.unitCount}</td>
                        <td className="px-4 py-2.5 text-right">
                          {property.openRequests}
                        </td>
                        <td className="px-4 py-2.5 text-right font-medium">
                          {formatMoney(property.totalSpend) ?? "$0"}
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-canvas">
                      <td className="px-4 py-2.5 font-medium">Total</td>
                      <td />
                      <td />
                      <td className="px-4 py-2.5 text-right font-semibold">
                        {formatMoney(spend) ?? "$0"}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  tone,
  accent,
}: {
  label: string;
  value: string;
  tone: string;
  accent: string;
}) {
  return (
    <div
      className={
        "rounded-xl border border-line border-l-4 bg-surface px-4 py-3 " + accent
      }
    >
      <dt className="text-xs font-medium text-muted">{label}</dt>
      <dd className={"mt-1 text-2xl font-semibold " + tone}>{value}</dd>
    </div>
  );
}

function StatusGroup({
  title,
  count,
  requests,
  from,
}: {
  title: string;
  count: number;
  requests: RequestRow[];
  from: string;
}) {
  return (
    <div className="rounded-xl border border-line bg-surface">
      <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
        <h3 className="text-sm font-semibold">{title}</h3>
        <span className="rounded-full bg-canvas px-2 py-0.5 text-xs font-medium text-muted">
          {count}
        </span>
      </div>
      {requests.length === 0 ? (
        <p className="px-4 py-4 text-xs text-muted">Nothing here right now.</p>
      ) : (
        <ul>
          {requests.map((request) => (
            <RequestRowItem key={request.id} request={request} from={from} />
          ))}
        </ul>
      )}
    </div>
  );
}
