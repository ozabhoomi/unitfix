"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Notice } from "@/components/Notice";
import { PriorityBadge, StatusBadge } from "@/components/Badges";
import { Select, TextArea, TextInput } from "@/components/Fields";
import { apiFetch, formatDate, formatMoney } from "@/lib/client";
import { flashNotice, takeFlash } from "@/lib/flash";
import { CATEGORIES, PRIORITIES, STATUSES, type RequestRow } from "@/lib/types";

type Feedback = { kind: "success" | "error"; text: string } | null;

type RequestForm = {
  title: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  vendorName: string;
  cost: string;
};

function toForm(request: RequestRow): RequestForm {
  return {
    title: request.title,
    description: request.description ?? "",
    category: request.category,
    priority: request.priority,
    status: request.status,
    vendorName: request.vendorName ?? "",
    cost: request.cost === null ? "" : String(request.cost),
  };
}

export default function RequestDetailPage() {
  return (
    <Suspense fallback={null}>
      <RequestDetailInner />
    </Suspense>
  );
}

function RequestDetailInner() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const from = searchParams.get("from") ?? "";

  const [request, setRequest] = useState<RequestRow | null>(null);
  const [missing, setMissing] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [form, setForm] = useState<RequestForm | null>(null);

  const back = from.startsWith("/")
    ? from
    : request?.unit?.property
      ? `/properties/${request.unit.property.id}`
      : "/requests";

  const backLabel = from === "/" ? "Back to dashboard" : "Back";

  async function load() {
    const result = await apiFetch<{ request: RequestRow }>(
      "GET",
      `/api/requests/${id}`
    );
    if (!result.ok) {
      setMissing(true);
      return;
    }
    setRequest(result.data.request);
    setForm(toForm(result.data.request));
  }

  useEffect(() => {
    Promise.resolve().then(async () => {
      const message = takeFlash();
      if (message) setFeedback({ kind: "success", text: message });
      await load();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (missing) {
    return (
      <div className="space-y-4">
        <p role="alert" className="text-sm text-danger">
          That maintenance request doesn&apos;t exist.
        </p>
        <Link href="/requests" className="text-sm font-medium text-accent">
          Back to requests
        </Link>
      </div>
    );
  }

  if (!request || !form) {
    return <p className="text-sm text-muted">Loading…</p>;
  }

  const unit = request.unit;
  const property = unit?.property;

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setFieldErrors({});
    const result = await apiFetch<{ request: RequestRow }>(
      "PUT",
      `/api/requests/${request!.id}`,
      form
    );
    if (!result.ok) {
      setFeedback({ kind: "error", text: result.error });
      setFieldErrors(result.fields ?? {});
      return;
    }
    flashNotice(`Request "${result.data.request.title}" updated.`);
    router.push(back);
  }

  async function deleteRequest() {
    setFeedback(null);
    if (!window.confirm(`Delete "${request!.title}"? This can't be undone.`)) {
      return;
    }
    const result = await apiFetch<{ id: string }>(
      "DELETE",
      `/api/requests/${request!.id}`
    );
    if (!result.ok) {
      setFeedback({ kind: "error", text: result.error });
      return;
    }
    flashNotice(`Request "${request!.title}" deleted.`);
    router.push(back);
  }

  function set<K extends keyof RequestForm>(key: K, value: string) {
    setForm((f) => ({ ...f!, [key]: value }));
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          href={back}
          className="text-xs font-medium text-muted hover:text-accent hover:underline"
        >
          ← {backLabel}
        </Link>
        <p className="mt-2 text-xs font-medium uppercase tracking-wide text-muted">
          {property ? (
            <>
              <Link
                href={`/properties/${property.id}`}
                className="hover:underline"
              >
                {property.name}
              </Link>{" "}
              / Unit {unit?.label}
            </>
          ) : (
            "No unit"
          )}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-semibold">{request.title}</h1>
          <StatusBadge status={request.status} />
          <PriorityBadge priority={request.priority} />
        </div>
      </div>

      {feedback && (
        <Notice kind={feedback.kind} onDismiss={() => setFeedback(null)}>
          {feedback.text}
        </Notice>
      )}

      <div className="flex flex-wrap gap-x-8 gap-y-2 rounded-xl border border-line bg-surface px-5 py-4 text-sm">
        <div>
          <dt className="text-xs text-muted">Category</dt>
          <dd className="font-medium">{request.category}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">Vendor</dt>
          <dd className="font-medium">{request.vendorName ?? "—"}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">Cost</dt>
          <dd className="font-medium">{formatMoney(request.cost) ?? "—"}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">Created</dt>
          <dd className="font-medium">{formatDate(request.createdAt)}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">Completed</dt>
          <dd className="font-medium">
            {request.completedAt ? formatDate(request.completedAt) : "Not yet"}
          </dd>
        </div>
      </div>

      <form
        onSubmit={save}
        className="space-y-4 rounded-xl border border-line bg-surface p-5"
        aria-label="Edit maintenance request"
      >
        <h2 className="text-lg font-semibold">Edit request</h2>
        <TextInput
          id="request-title"
          label="Title"
          value={form.title}
          onChange={(title) => set("title", title)}
          error={fieldErrors.title}
        />
        <TextArea
          id="request-description"
          label="Description (optional)"
          value={form.description}
          onChange={(description) => set("description", description)}
          error={fieldErrors.description}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            id="request-category"
            label="Category"
            value={form.category}
            onChange={(category) => set("category", category)}
            options={CATEGORIES}
            error={fieldErrors.category}
          />
          <Select
            id="request-priority"
            label="Priority"
            value={form.priority}
            onChange={(priority) => set("priority", priority)}
            options={PRIORITIES}
            error={fieldErrors.priority}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            id="request-status"
            label="Status"
            value={form.status}
            onChange={(status) => set("status", status)}
            options={STATUSES}
            error={fieldErrors.status}
          />
          <div>
            <TextInput
              id="request-vendor"
              label="Vendor name"
              value={form.vendorName}
              onChange={(vendorName) => set("vendorName", vendorName)}
              error={fieldErrors.vendorName}
              placeholder="e.g. Bay Area Plumbing Co."
            />
            {form.status === "Completed" &&
              !form.vendorName.trim() &&
              !fieldErrors.vendorName && (
                <p className="mt-1 text-xs text-muted">
                  A vendor name is required to mark a request Completed.
                </p>
              )}
          </div>
        </div>
        <div>
          <TextInput
            id="request-cost"
            label="Cost in USD"
            type="text"
            value={form.cost}
            onChange={(cost) => set("cost", cost)}
            error={fieldErrors.cost}
            placeholder="e.g. 120.00"
          />
          {form.status === "Completed" &&
            form.cost.trim() === "" &&
            !fieldErrors.cost && (
              <p className="mt-1 text-xs text-muted">
                A cost is required to mark a request Completed. Enter 0 if the
                repair was free.
              </p>
            )}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            className="rounded-full bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-deep"
          >
            Save changes
          </button>
          <button
            type="button"
            onClick={deleteRequest}
            className="rounded-full border border-line px-4 py-2 text-sm font-medium text-danger hover:border-danger hover:bg-danger-soft"
          >
            Delete request
          </button>
          <p className="text-xs text-muted">
            Reopen a completed request by setting its status back to Open or
            Scheduled — the completed date is cleared.
          </p>
        </div>
      </form>
    </div>
  );
}
