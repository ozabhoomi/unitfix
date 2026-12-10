"use client";

import { useEffect, useState } from "react";
import { EmptyState } from "@/components/EmptyState";
import { RequestItem } from "@/components/RequestItem";
import { apiFetch } from "@/lib/client";
import type { RequestRow } from "@/lib/types";

export default function RequestsPage() {
  const [requests, setRequests] = useState<RequestRow[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    Promise.resolve().then(async () => {
      const result = await apiFetch<{ requests: RequestRow[] }>(
        "GET",
        "/api/requests"
      );
      if (!result.ok) {
        setLoadError(result.error);
        return;
      }
      setRequests(result.data.requests);
    });
  }, []);

  if (loadError) {
    return <p role="alert" className="text-sm text-danger">{loadError}</p>;
  }

  if (requests === null) {
    return <p className="text-sm text-muted">Loading…</p>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Requests</h1>
        <p className="mt-1 text-sm text-muted">
          All maintenance requests across your properties, newest first.
        </p>
      </div>
      {requests.length === 0 ? (
        <EmptyState
          title="No maintenance requests yet"
          hint="Open a property, pick a unit, and log your first request."
          linkHref="/properties"
          linkLabel="Go to properties"
        />
      ) : (
        <ul className="space-y-2">
          {requests.map((request) => (
            <RequestItem key={request.id} request={request} />
          ))}
        </ul>
      )}
    </div>
  );
}
