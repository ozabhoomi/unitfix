"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { EmptyState } from "@/components/EmptyState";
import { Notice } from "@/components/Notice";
import { TextInput } from "@/components/Fields";
import { apiFetch, formatMoney } from "@/lib/client";
import type { PropertyRow } from "@/lib/types";

type Feedback = { kind: "success" | "error"; text: string } | null;

export default function PropertiesPage() {
  const [properties, setProperties] = useState<PropertyRow[] | null>(null);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ name: "", address: "" });

  async function load() {
    const result = await apiFetch<{ properties: PropertyRow[] }>(
      "GET",
      "/api/properties"
    );
    if (!result.ok) {
      setFeedback({ kind: "error", text: result.error });
      return;
    }
    setProperties(result.data.properties);
  }

  useEffect(() => {
    Promise.resolve().then(load);
  }, []);

  async function submitCreate(event: React.FormEvent) {
    event.preventDefault();
    setFieldErrors({});
    const result = await apiFetch<{ property: PropertyRow }>(
      "POST",
      "/api/properties",
      form
    );
    if (!result.ok) {
      setFeedback({ kind: "error", text: result.error });
      setFieldErrors(result.fields ?? {});
      return;
    }
    setForm({ name: "", address: "" });
    setCreating(false);
    setFeedback({
      kind: "success",
      text: `Property "${result.data.property.name}" added.`,
    });
    await load();
  }

  async function deleteProperty(property: PropertyRow) {
    setFeedback(null);
    setFieldErrors({});
    if (
      !window.confirm(
        `Delete "${property.name}"? This can't be undone. Only properties with no units can be deleted.`
      )
    ) {
      return;
    }
    const result = await apiFetch<{ id: string }>(
      "DELETE",
      `/api/properties/${property.id}`
    );
    if (!result.ok) {
      setFeedback({ kind: "error", text: result.error });
      return;
    }
    setFeedback({ kind: "success", text: `Property "${property.name}" deleted.` });
    await load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Properties</h1>
          <p className="mt-1 text-sm text-muted">
            Your rentals, with unit counts and repair spend.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setCreating((open) => !open);
            setFeedback(null);
            setFieldErrors({});
          }}
          className="rounded-full bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-deep"
          aria-expanded={creating}
        >
          {creating ? "Cancel" : "Add property"}
        </button>
      </div>

      {feedback && (
        <Notice kind={feedback.kind} onDismiss={() => setFeedback(null)}>
          {feedback.text}
        </Notice>
      )}

      {creating && (
        <form
          onSubmit={submitCreate}
          className="space-y-4 rounded-xl border border-line bg-surface p-5"
          aria-label="Add property"
        >
          <TextInput
            id="property-name"
            label="Property name"
            value={form.name}
            onChange={(name) => setForm((f) => ({ ...f, name }))}
            error={fieldErrors.name}
            placeholder="Maple Court Duplex"
          />
          <TextInput
            id="property-address"
            label="Address"
            value={form.address}
            onChange={(address) => setForm((f) => ({ ...f, address }))}
            error={fieldErrors.address}
            placeholder="42 Maple Ct, San Jose, CA"
          />
          <button
            type="submit"
            className="rounded-full bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-deep"
          >
            Save property
          </button>
        </form>
      )}

      {properties === null ? (
        <p className="text-sm text-muted">Loading…</p>
      ) : properties.length === 0 ? (
        <EmptyState
          title="No properties yet"
          hint="Add your first property with the button above, then add its units."
        />
      ) : (
        <ul className="space-y-3">
          {properties.map((property) => (
            <li
              key={property.id}
              className="rounded-xl border border-line bg-surface p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-semibold">
                    <Link
                      href={`/properties/${property.id}`}
                      className="text-accent-deep hover:underline"
                    >
                      {property.name}
                    </Link>
                  </h2>
                  <p className="text-sm text-muted">{property.address}</p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteProperty(property)}
                  className="rounded-full border border-line px-3 py-1.5 text-xs font-medium text-danger hover:border-danger hover:bg-danger-soft"
                >
                  Delete
                </button>
              </div>
              <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm">
                <div className="flex gap-1">
                  <dt className="text-muted">Units:</dt>
                  <dd className="font-medium">{property.unitCount}</dd>
                </div>
                <div className="flex gap-1">
                  <dt className="text-muted">Open requests:</dt>
                  <dd className="font-medium">{property.openRequests}</dd>
                </div>
                <div className="flex gap-1">
                  <dt className="text-muted">Repair spend:</dt>
                  <dd className="font-medium">
                    {formatMoney(property.totalSpend) ?? "$0"}
                  </dd>
                </div>
              </dl>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
