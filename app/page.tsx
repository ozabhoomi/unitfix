"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Notice } from "@/components/Notice";
import { Select, TextArea, TextInput } from "@/components/Fields";
import { BoardCard, PriorityTag } from "@/components/BoardCard";
import { EmptyState } from "@/components/EmptyState";
import { apiFetch, formatDate, formatMoney } from "@/lib/client";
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
  const urgentNotDone = requests.filter(
    (r) => r.priority === "Urgent" && r.status !== "Completed"
  );
  const attention = requests.filter(
    (r) =>
      (r.priority === "Urgent" && r.status !== "Completed") ||
      r.status === "Open"
  );
  const attentionIds = new Set(attention.map((r) => r.id));
  const boardOpen = open.filter((r) => !attentionIds.has(r.id));
  const boardScheduled = scheduled.filter((r) => !attentionIds.has(r.id));
  const boardCompleted = completed.filter((r) => !attentionIds.has(r.id));
  const spend = properties.reduce((sum, p) => sum + p.totalSpend, 0);

  return (
    <div className="space-y-8">
      <div className="border-b border-line pb-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
            <p className="mt-1 text-sm text-muted">
              {open.length + scheduled.length} active{" "}
              {open.length + scheduled.length === 1 ? "request" : "requests"}{" "}
              across {properties.length}{" "}
              {properties.length === 1 ? "property" : "properties"}.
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
            className="rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-accent-deep"
          >
            {quickOpen ? "Cancel" : "+ New request"}
          </button>
        </div>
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
            className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-deep"
          >
            Create request
          </button>
        </form>
      )}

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
          <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="Open" value={String(open.length)} />
            <StatCard label="Scheduled" value={String(scheduled.length)} />
            <StatCard
              label="Urgent, not done"
              value={String(urgentNotDone.length)}
              tone={urgentNotDone.length > 0 ? "text-danger" : "text-ink"}
            />
            <StatCard label="Total spend" value={formatMoney(spend) ?? "$0"} />
          </dl>

          {attention.length > 0 && (
            <section aria-labelledby="attention">
              <h2
                id="attention"
                className="flex items-center gap-2 text-lg font-semibold"
              >
                Needs attention
                {urgentNotDone.length > 0 && (
                  <span className="rounded-full bg-danger-soft px-2 py-0.5 text-xs font-medium text-danger">
                    {urgentNotDone.length}{" "}
                    {urgentNotDone.length === 1 ? "urgent" : "urgent"}
                  </span>
                )}
              </h2>
              <ul className="mt-3 space-y-2">
                {attention.map((request) => (
                  <li key={request.id}>
                    <a
                      href={`/requests/${request.id}?from=/`}
                      className={
                        "block rounded-lg border bg-surface p-3 transition-colors hover:border-accent " +
                        (request.priority === "Urgent"
                          ? "border-l-4 border-l-danger"
                          : "border-line")
                      }
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-sm font-medium">
                          {request.title}
                        </span>
                        <PriorityTag priority={request.priority} />
                      </div>
                      <p className="mt-1 text-xs text-muted">
                        {request.unit?.property?.name} · Unit{" "}
                        {request.unit?.label} · {request.category} · created{" "}
                        {formatDate(request.createdAt)}
                      </p>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section aria-labelledby="board">
            <h2 id="board" className="text-lg font-semibold">
              Workflow
            </h2>
            <div className="mt-3 grid gap-4 md:grid-cols-3">
              <BoardColumn
                label="Opened"
                dot="bg-amber"
                requests={boardOpen}
                from="/"
                emptyNote="Open items are in Needs attention above."
              />
              <BoardColumn
                label="Scheduled"
                dot="bg-info"
                requests={boardScheduled}
                from="/"
                emptyNote="Nothing in progress right now."
              />
              <BoardColumn
                label="Completed"
                dot="bg-good"
                requests={boardCompleted}
                from="/"
                emptyNote="Nothing completed yet."
              />
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function StatCard({ label, value, tone = "text-ink" }: { label: string; value: string; tone?: string }) {
  return (
    <div className="rounded-xl border border-line bg-surface px-4 py-3">
      <dt className="text-xs font-medium uppercase tracking-wide text-muted">
        {label}
      </dt>
      <dd className={"mt-1 text-2xl font-bold " + tone}>{value}</dd>
    </div>
  );
}

function BoardColumn({
  label,
  dot,
  requests,
  from,
  emptyNote,
}: {
  label: string;
  dot: string;
  requests: RequestRow[];
  from: string;
  emptyNote: string;
}) {
  return (
    <div className="rounded-xl border border-line bg-canvas p-2">
      <div className="flex items-center gap-2 px-2 py-1.5">
        <span aria-hidden className={"h-2 w-2 rounded-full " + dot} />
        <h3 className="text-sm font-semibold">{label}</h3>
        <span className="ml-auto rounded-full bg-surface px-2 py-0.5 text-xs font-medium text-muted">
          {requests.length}
        </span>
      </div>
      {requests.length === 0 ? (
        <p className="px-2 pb-2 pt-1 text-xs text-muted">{emptyNote}</p>
      ) : (
        <ul className="space-y-2">
          {requests.map((request) => (
            <BoardCard key={request.id} request={request} from={from} showPriority={false} />
          ))}
        </ul>
      )}
    </div>
  );
}
