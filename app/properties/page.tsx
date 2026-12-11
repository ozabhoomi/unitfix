"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { EmptyState } from "@/components/EmptyState";
import { Notice } from "@/components/Notice";
import { TextInput } from "@/components/Fields";
import { BuildingIcon } from "@/components/BuildingIcon";
import { apiFetch, formatMoney } from "@/lib/client";
import { takeFlash } from "@/lib/flash";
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
    Promise.resolve().then(async () => {
      const message = takeFlash();
      if (message) setFeedback({ kind: "success", text: message });
      await load();
    });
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
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Properties</h1>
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
          aria-expanded={creating}
          className="rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-accent-deep"
        >
          {creating ? "Cancel" : "+ Add property"}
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
          <h2 className="text-lg font-semibold">New property</h2>
          <div className="grid gap-4 sm:grid-cols-2">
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
          </div>
          <button
            type="submit"
            className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-deep"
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
        <ul className="space-y-4">
          {properties.map((property) => (
            <li
              key={property.id}
              className="overflow-hidden rounded-xl border border-line bg-surface"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 bg-accent-soft px-5 py-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-accent-deep shadow-sm">
                    <BuildingIcon className="h-5 w-5" />
                  </span>
                  <div>
                    <h2 className="font-semibold text-accent-deep">
                      <Link
                        href={`/properties/${property.id}`}
                        className="hover:underline"
                      >
                        {property.name}
                      </Link>
                    </h2>
                    <p className="text-xs text-muted">{property.address}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => deleteProperty(property)}
                  className="rounded-full border border-accent/20 bg-white px-3 py-1.5 text-xs font-medium text-danger hover:border-danger"
                >
                  Delete
                </button>
              </div>
              <dl className="grid grid-cols-3 divide-x divide-line px-5 py-3">
                <div className="px-1">
                  <dt className="text-xs text-muted">Units</dt>
                  <dd className="text-lg font-semibold">{property.unitCount}</dd>
                </div>
                <div className="px-4">
                  <dt className="text-xs text-muted">Open requests</dt>
                  <dd className="text-lg font-semibold">
                    {property.openRequests}
                  </dd>
                </div>
                <div className="px-1">
                  <dt className="text-xs text-muted">Repair spend</dt>
                  <dd className="text-lg font-semibold">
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
