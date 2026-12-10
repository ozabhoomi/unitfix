export type ApiFailure = {
  ok: false;
  error: string;
  fields?: Record<string, string>;
};

export async function apiFetch<T>(
  method: "GET" | "POST" | "PUT" | "DELETE",
  path: string,
  body?: unknown
): Promise<{ ok: true; data: T } | ApiFailure> {
  try {
    const res = await fetch(path, {
      method,
      headers: body ? { "content-type": "application/json" } : undefined,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const json = await res.json().catch(() => null);
    if (res.ok) return { ok: true, data: json as T };
    if (json && typeof json === "object" && "error" in json) {
      const failure = json as { error: string; fields?: Record<string, string> };
      return {
        ok: false,
        error: failure.error,
        fields: failure.fields,
      };
    }
    return { ok: false, error: `Request failed with status ${res.status}.` };
  } catch {
    return { ok: false, error: "Can't reach the server. Check your connection and try again." };
  }
}

export function formatMoney(cost: number | null): string | null {
  if (cost === null) return null;
  return cost.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
