import { loggedJson, readJsonBody, validationError } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { serializeRequest } from "@/lib/serialize";
import {
  CATEGORIES,
  PRIORITIES,
  STATUSES,
  UUID_PATTERN,
  enumField,
  validateRequestCreate,
} from "@/lib/validate";
import type { Prisma } from "@/lib/generated/prisma/client";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const unitId = searchParams.get("unitId");
  const propertyId = searchParams.get("propertyId");
  const status = searchParams.get("status");
  const category = searchParams.get("category");
  const priority = searchParams.get("priority");

  if (unitId !== null && !UUID_PATTERN.test(unitId)) {
    return loggedJson(
      "GET",
      "/api/requests",
      { error: "The unitId filter must be a valid id." },
      400
    );
  }

  if (propertyId !== null && !UUID_PATTERN.test(propertyId)) {
    return loggedJson(
      "GET",
      "/api/requests",
      { error: "The propertyId filter must be a valid id." },
      400
    );
  }

  const statusFilter = enumField(status, "Status", STATUSES, false);
  if (status !== null && !statusFilter.ok) {
    return loggedJson("GET", "/api/requests", { error: statusFilter.message }, 400);
  }
  const categoryFilter = enumField(category, "Category", CATEGORIES, false);
  if (category !== null && !categoryFilter.ok) {
    return loggedJson("GET", "/api/requests", { error: categoryFilter.message }, 400);
  }
  const priorityFilter = enumField(priority, "Priority", PRIORITIES, false);
  if (priority !== null && !priorityFilter.ok) {
    return loggedJson("GET", "/api/requests", { error: priorityFilter.message }, 400);
  }

  const where: Prisma.MaintenanceRequestWhereInput = {
    ...(unitId ? { unitId } : {}),
    ...(propertyId ? { unit: { propertyId } } : {}),
    ...(statusFilter.ok && statusFilter.value ? { status: statusFilter.value } : {}),
    ...(categoryFilter.ok && categoryFilter.value ? { category: categoryFilter.value } : {}),
    ...(priorityFilter.ok && priorityFilter.value ? { priority: priorityFilter.value } : {}),
  };

  try {
    const requests = await prisma.maintenanceRequest.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: { unit: { include: { property: true } } },
    });
    return loggedJson(
      "GET",
      "/api/requests",
      { requests: requests.map((request) => serializeRequest(request, true)) },
      200,
      { "Cache-Control": "no-store" }
    );
  } catch {
    return loggedJson(
      "GET",
      "/api/requests",
      { error: "Something went wrong loading requests." },
      500
    );
  }
}

export async function POST(request: Request) {
  const body = await readJsonBody(request);
  if (!body) {
    return loggedJson(
      "POST",
      "/api/requests",
      { error: "Request body must be valid JSON." },
      400
    );
  }

  const { errors, values } = validateRequestCreate(body);

  const unitId = typeof body.unitId === "string" ? body.unitId.trim() : "";
  if (!UUID_PATTERN.test(unitId)) {
    errors.unitId = "That unit doesn't exist.";
  }

  if (Object.keys(errors).length > 0) {
    return validationError("POST", "/api/requests", errors);
  }

  try {
    const unit = await prisma.unit.findUnique({ where: { id: unitId } });
    if (!unit) {
      return validationError("POST", "/api/requests", {
        unitId: "That unit doesn't exist.",
      });
    }
    const created = await prisma.maintenanceRequest.create({
      data: { ...values, status: "Open", unitId },
    });
    const saved = await prisma.maintenanceRequest.findUnique({
      where: { id: created.id },
      include: { unit: { include: { property: true } } },
    });
    return loggedJson(
      "POST",
      "/api/requests",
      { request: serializeRequest(saved!, true) },
      201
    );
  } catch {
    return loggedJson(
      "POST",
      "/api/requests",
      { error: "Something went wrong saving the request." },
      500
    );
  }
}
