"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Notice } from "@/components/Notice";
import { Select, TextArea, TextInput } from "@/components/Fields";
import { RequestItem } from "@/components/RequestItem";
import { BuildingIcon } from "@/components/BuildingIcon";
import { apiFetch, formatMoney } from "@/lib/client";
import { takeFlash } from "@/lib/flash";
import { CATEGORIES, PRIORITIES, type PropertyRow, type UnitRow } from "@/lib/types";

type Feedback = { kind: "success" | "error"; text: string } | null;

const EMPTY_REQUEST_FORM = {
  title: "",
  description: "",
  category: "Plumbing",
  priority: "Medium",
};

export default function PropertyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const [property, setProperty] = useState<PropertyRow | null>(null);
  const [missing, setMissing] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const [editingProperty, setEditingProperty] = useState(false);
  const [propertyForm, setPropertyForm] = useState({ name: "", address: "" });

  const [addingUnit, setAddingUnit] = useState(false);
  const [unitForm, setUnitForm] = useState({ label: "", tenantName: "", tenantPhone: "" });
  const [editingUnitId, setEditingUnitId] = useState<string | null>(null);
  const [unitEditForm, setUnitEditForm] = useState({ label: "", tenantName: "", tenantPhone: "" });

  const [requestUnitId, setRequestUnitId] = useState<string | null>(null);
  const [requestForm, setRequestForm] = useState(EMPTY_REQUEST_FORM);

  async function load(id: string) {
    const result = await apiFetch<{ property: PropertyRow }>(
      "GET",
      `/api/properties/${id}`
    );
    if (!result.ok) {
      setMissing(true);
      return;
    }
    setProperty(result.data.property);
  }

  useEffect(() => {
    Promise.resolve().then(async () => {
      const message = takeFlash();
      if (message) setFeedback({ kind: "success", text: message });
      const { id } = await params;
      await load(id);
    });
  }, [params]);

  if (missing) {
    return (
      <div className="space-y-4">
        <p role="alert" className="text-sm text-danger">
          That property doesn&apos;t exist.
        </p>
        <Link href="/properties" className="text-sm font-medium text-accent">
          Back to properties
        </Link>
      </div>
    );
  }

  if (!property) {
    return <p className="text-sm text-muted">Loading…</p>;
  }

  async function refresh() {
    await load(property!.id);
  }

  async function saveProperty(event: React.FormEvent) {
    event.preventDefault();
    setFieldErrors({});
    const result = await apiFetch<{ property: PropertyRow }>(
      "PUT",
      `/api/properties/${property!.id}`,
      propertyForm
    );
    if (!result.ok) {
      setFeedback({ kind: "error", text: result.error });
      setFieldErrors(result.fields ?? {});
      return;
    }
    setEditingProperty(false);
    setFeedback({ kind: "success", text: "Property updated." });
    await refresh();
  }

  async function deleteProperty() {
    setFeedback(null);
    if (
      !window.confirm(
        `Delete "${property!.name}"? This can't be undone. Only properties with no units can be deleted.`
      )
    ) {
      return;
    }
    const result = await apiFetch<{ id: string }>(
      "DELETE",
      `/api/properties/${property!.id}`
    );
    if (!result.ok) {
      setFeedback({ kind: "error", text: result.error });
      return;
    }
    router.push("/properties");
  }

  async function addUnit(event: React.FormEvent) {
    event.preventDefault();
    setFieldErrors({});
    const result = await apiFetch<{ unit: UnitRow }>("POST", "/api/units", {
      ...unitForm,
      propertyId: property!.id,
    });
    if (!result.ok) {
      setFeedback({ kind: "error", text: result.error });
      setFieldErrors(result.fields ?? {});
      return;
    }
    setUnitForm({ label: "", tenantName: "", tenantPhone: "" });
    setAddingUnit(false);
    setFeedback({ kind: "success", text: `Unit ${result.data.unit.label} added.` });
    await refresh();
  }

  async function saveUnit(event: React.FormEvent, unitId: string) {
    event.preventDefault();
    setFieldErrors({});
    const result = await apiFetch<{ unit: UnitRow }>(
      "PUT",
      `/api/units/${unitId}`,
      unitEditForm
    );
    if (!result.ok) {
      setFeedback({ kind: "error", text: result.error });
      setFieldErrors(result.fields ?? {});
      return;
    }
    setEditingUnitId(null);
    setFeedback({ kind: "success", text: "Unit updated." });
    await refresh();
  }

  async function deleteUnit(unit: UnitRow) {
    setFeedback(null);
    if (
      !window.confirm(
        `Delete unit ${unit.label}? This can't be undone. Only units with no requests can be deleted.`
      )
    ) {
      return;
    }
    const result = await apiFetch<{ id: string }>("DELETE", `/api/units/${unit.id}`);
    if (!result.ok) {
      setFeedback({ kind: "error", text: result.error });
      return;
    }
    setFeedback({ kind: "success", text: `Unit ${unit.label} deleted.` });
    await refresh();
  }

  async function createRequest(event: React.FormEvent, unitId: string) {
    event.preventDefault();
    setFieldErrors({});
    const result = await apiFetch<{ request: { title: string } }>(
      "POST",
      "/api/requests",
      { ...requestForm, unitId }
    );
    if (!result.ok) {
      setFeedback({ kind: "error", text: result.error });
      setFieldErrors(result.fields ?? {});
      return;
    }
    setRequestUnitId(null);
    setRequestForm(EMPTY_REQUEST_FORM);
    setFeedback({
      kind: "success",
      text: `Request "${result.data.request.title}" created.`,
    });
    await refresh();
  }

  return (
    <div className="space-y-8">
      <div className="overflow-hidden rounded-xl border border-line bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-accent-soft px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white text-accent-deep shadow-sm">
              <BuildingIcon className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted">
                <Link href="/properties" className="hover:underline">
                  Properties
                </Link>{" "}
                / {property.name}
              </p>
              <h1 className="text-xl font-bold text-accent-deep">
                {property.name}
              </h1>
              <p className="text-xs text-muted">{property.address}</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setEditingProperty((open) => !open);
                setPropertyForm({ name: property.name, address: property.address });
                setFieldErrors({});
              }}
              aria-expanded={editingProperty}
              className="rounded-full border border-accent/20 bg-white px-3 py-1.5 text-xs font-medium hover:border-accent"
            >
              {editingProperty ? "Cancel edit" : "Edit property"}
            </button>
            <button
              type="button"
              onClick={deleteProperty}
              className="rounded-full border border-accent/20 bg-white px-3 py-1.5 text-xs font-medium text-danger hover:border-danger"
            >
              Delete property
            </button>
          </div>
        </div>
        <dl className="grid grid-cols-2 divide-line sm:grid-cols-4 sm:divide-x">
          <MiniStat label="Units" value={String(property.unitCount)} />
          <MiniStat
            label="Open requests"
            value={String(property.openRequests)}
            tone={property.openRequests > 0 ? "text-amber" : "text-ink"}
          />
          <MiniStat
            label="Total repair spend"
            value={formatMoney(property.totalSpend) ?? "$0"}
            tone="text-accent-deep"
          />
          <MiniStat
            label="Requests logged"
            value={String(
              property.units?.reduce((n, u) => n + (u.requests?.length ?? 0), 0) ?? 0
            )}
          />
        </dl>
      </div>

      {feedback && (
        <Notice kind={feedback.kind} onDismiss={() => setFeedback(null)}>
          {feedback.text}
        </Notice>
      )}

      {editingProperty && (
        <form
          onSubmit={saveProperty}
          className="space-y-4 rounded-xl border border-line bg-surface p-5"
          aria-label="Edit property"
        >
          <h2 className="text-lg font-semibold">Edit property</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput
              id="edit-property-name"
              label="Property name"
              value={propertyForm.name}
              onChange={(name) => setPropertyForm((f) => ({ ...f, name }))}
              error={fieldErrors.name}
            />
            <TextInput
              id="edit-property-address"
              label="Address"
              value={propertyForm.address}
              onChange={(address) => setPropertyForm((f) => ({ ...f, address }))}
              error={fieldErrors.address}
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-deep"
          >
            Save changes
          </button>
        </form>
      )}

      <section aria-labelledby="units">
        <div className="flex items-center justify-between">
          <h2 id="units" className="text-lg font-semibold">
            Units ({property.unitCount})
          </h2>
          <button
            type="button"
            onClick={() => {
              setAddingUnit((open) => !open);
              setFeedback(null);
              setFieldErrors({});
            }}
            aria-expanded={addingUnit}
            className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-deep"
          >
            {addingUnit ? "Cancel" : "+ Add unit"}
          </button>
        </div>

        {addingUnit && (
          <form
            onSubmit={addUnit}
            className="mt-3 space-y-4 rounded-xl border border-line bg-surface p-5"
            aria-label="Add unit"
          >
            <div className="grid gap-4 sm:grid-cols-3">
              <TextInput
                id="unit-label"
                label="Unit label"
                value={unitForm.label}
                onChange={(label) => setUnitForm((f) => ({ ...f, label }))}
                error={fieldErrors.label}
                placeholder="1A"
              />
              <TextInput
                id="unit-tenant-name"
                label="Tenant name (optional)"
                value={unitForm.tenantName}
                onChange={(tenantName) => setUnitForm((f) => ({ ...f, tenantName }))}
                error={fieldErrors.tenantName}
              />
              <TextInput
                id="unit-tenant-phone"
                label="Tenant phone (optional)"
                value={unitForm.tenantPhone}
                onChange={(tenantPhone) => setUnitForm((f) => ({ ...f, tenantPhone }))}
                error={fieldErrors.tenantPhone}
              />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-deep"
            >
              Save unit
            </button>
          </form>
        )}

        {property.units?.length === 0 ? (
          <p className="mt-3 rounded-xl border border-dashed border-line bg-surface px-6 py-8 text-center text-sm text-muted">
            No units yet. Use &ldquo;Add unit&rdquo; to create one.
          </p>
        ) : (
          <ul className="mt-3 space-y-4">
            {property.units?.map((unit) => {
              const unitSpend =
                Math.round(
                  (unit.requests?.reduce(
                    (sum, r) => sum + (r.cost ?? 0),
                    0
                  ) ?? 0) * 100
                ) / 100;
              const isEditing = editingUnitId === unit.id;
              const requestOpen = requestUnitId === unit.id;
              return (
                <li
                  key={unit.id}
                  className="overflow-hidden rounded-xl border border-line bg-surface"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-canvas px-4 py-3">
                    <div>
                      <h3 className="font-semibold">
                        Unit {unit.label}
                        {unit.tenantName ? (
                          <span className="ml-2 text-xs font-normal text-muted">
                            {unit.tenantName}
                            {unit.tenantPhone ? ` · ${unit.tenantPhone}` : ""}
                          </span>
                        ) : (
                          <span className="ml-2 text-xs font-normal text-muted">
                            Vacant
                          </span>
                        )}
                      </h3>
                      <p className="text-xs text-muted">
                        Repair spend: {formatMoney(unitSpend) ?? "$0"}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setRequestUnitId(requestOpen ? null : unit.id);
                          setRequestForm(EMPTY_REQUEST_FORM);
                          setFieldErrors({});
                          setEditingUnitId(null);
                        }}
                        aria-expanded={requestOpen}
                        className="rounded-full bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-deep"
                      >
                        {requestOpen ? "Cancel request" : "+ New request"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingUnitId(isEditing ? null : unit.id);
                          setUnitEditForm({
                            label: unit.label,
                            tenantName: unit.tenantName ?? "",
                            tenantPhone: unit.tenantPhone ?? "",
                          });
                          setFieldErrors({});
                          setRequestUnitId(null);
                        }}
                        aria-expanded={isEditing}
                        className="rounded-full border border-line px-3 py-1.5 text-xs font-medium hover:bg-surface"
                      >
                        {isEditing ? "Cancel edit" : "Edit"}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteUnit(unit)}
                        className="rounded-full border border-line px-3 py-1.5 text-xs font-medium text-danger hover:border-danger"
                      >
                        Delete
                      </button>
                    </div>
                  </div>

                  {isEditing && (
                    <form
                      onSubmit={(event) => saveUnit(event, unit.id)}
                      className="space-y-4 border-b border-line bg-canvas p-4"
                      aria-label={`Edit unit ${unit.label}`}
                    >
                      <div className="grid gap-4 sm:grid-cols-3">
                        <TextInput
                          id={`edit-unit-label-${unit.id}`}
                          label="Unit label"
                          value={unitEditForm.label}
                          onChange={(label) => setUnitEditForm((f) => ({ ...f, label }))}
                          error={fieldErrors.label}
                        />
                        <TextInput
                          id={`edit-unit-tenant-${unit.id}`}
                          label="Tenant name (optional)"
                          value={unitEditForm.tenantName}
                          onChange={(tenantName) =>
                            setUnitEditForm((f) => ({ ...f, tenantName }))
                          }
                          error={fieldErrors.tenantName}
                        />
                        <TextInput
                          id={`edit-unit-phone-${unit.id}`}
                          label="Tenant phone (optional)"
                          value={unitEditForm.tenantPhone}
                          onChange={(tenantPhone) =>
                            setUnitEditForm((f) => ({ ...f, tenantPhone }))
                          }
                          error={fieldErrors.tenantPhone}
                        />
                      </div>
                      <button
                        type="submit"
                        className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-deep"
                      >
                        Save unit
                      </button>
                    </form>
                  )}

                  {requestOpen && (
                    <form
                      onSubmit={(event) => createRequest(event, unit.id)}
                      className="space-y-4 border-b border-line bg-canvas p-4"
                      aria-label={`New maintenance request for unit ${unit.label}`}
                    >
                      <TextInput
                        id={`request-title-${unit.id}`}
                        label="Title"
                        value={requestForm.title}
                        onChange={(title) => setRequestForm((f) => ({ ...f, title }))}
                        error={fieldErrors.title}
                        placeholder="Kitchen faucet dripping"
                      />
                      <TextArea
                        id={`request-description-${unit.id}`}
                        label="Description (optional)"
                        value={requestForm.description}
                        onChange={(description) =>
                          setRequestForm((f) => ({ ...f, description }))
                        }
                        error={fieldErrors.description}
                      />
                      <div className="grid gap-4 sm:grid-cols-2">
                        <Select
                          id={`request-category-${unit.id}`}
                          label="Category"
                          value={requestForm.category}
                          onChange={(category) => setRequestForm((f) => ({ ...f, category }))}
                          options={CATEGORIES}
                          error={fieldErrors.category}
                        />
                        <Select
                          id={`request-priority-${unit.id}`}
                          label="Priority"
                          value={requestForm.priority}
                          onChange={(priority) => setRequestForm((f) => ({ ...f, priority }))}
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

                  {unit.requests && unit.requests.length > 0 ? (
                    <ul>
                      {unit.requests.map((request) => (
                        <RequestItem
                          key={request.id}
                          request={request}
                          showUnit={false}
                          from={`/properties/${property.id}`}
                        />
                      ))}
                    </ul>
                  ) : (
                    <p className="px-4 py-5 text-center text-xs text-muted">
                      No requests for this unit yet.
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

function MiniStat({
  label,
  value,
  tone = "text-ink",
}: {
  label: string;
  value: string;
  tone?: string;
}) {
  return (
    <div className="px-5 py-3">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className={"mt-0.5 text-lg font-semibold " + tone}>{value}</dd>
    </div>
  );
}
