import { NextResponse } from "next/server";
import { UUID_PATTERN } from "./validate";

export function loggedJson(
  method: string,
  path: string,
  data: unknown,
  status: number,
  headers?: Record<string, string>
) {
  console.log(`[api] ${method} ${path} ${status}`);
  return NextResponse.json(data, { status, headers });
}

export function validationError(
  method: string,
  path: string,
  errors: Record<string, string>
) {
  return loggedJson(
    method,
    path,
    { error: "Please fix the highlighted fields.", fields: errors },
    400
  );
}

export async function readJsonBody(
  request: Request
): Promise<Record<string, unknown> | null> {
  try {
    const body = await request.json();
    if (body && typeof body === "object" && !Array.isArray(body)) {
      return body as Record<string, unknown>;
    }
    return null;
  } catch {
    return null;
  }
}

export function unknownId(id: string): boolean {
  return !UUID_PATTERN.test(id);
}
