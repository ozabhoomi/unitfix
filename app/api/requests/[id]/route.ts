import { loggedJson, readJsonBody, unknownId, validationError } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { serializeRequest } from "@/lib/serialize";
import { validateRequestUpdate } from "@/lib/validate";

type RequestRouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: RequestRouteContext) {
  const { id } = await params;
  if (unknownId(id)) {
    return loggedJson(
      "GET",
      `/api/requests/${id}`,
      { error: "That maintenance request doesn't exist." },
      404
    );
  }

  try {
    const request = await prisma.maintenanceRequest.findUnique({
      where: { id },
      include: { unit: { include: { property: true } } },
    });
    if (!request) {
      return loggedJson(
        "GET",
        `/api/requests/${id}`,
        { error: "That maintenance request doesn't exist." },
        404
      );
    }
    return loggedJson(
      "GET",
      `/api/requests/${id}`,
      { request: serializeRequest(request, true) },
      200
    );
  } catch {
    return loggedJson(
      "GET",
      `/api/requests/${id}`,
      { error: "Something went wrong loading the request." },
      500
    );
  }
}

export async function PUT(request: Request, { params }: RequestRouteContext) {
  const { id } = await params;
  if (unknownId(id)) {
    return loggedJson(
      "PUT",
      `/api/requests/${id}`,
      { error: "That maintenance request doesn't exist." },
      404
    );
  }

  const body = await readJsonBody(request);
  if (!body) {
    return loggedJson(
      "PUT",
      `/api/requests/${id}`,
      { error: "Request body must be valid JSON." },
      400
    );
  }

  const { errors, values } = validateRequestUpdate(body);
  if (Object.keys(errors).length > 0) {
    return validationError("PUT", `/api/requests/${id}`, errors);
  }

  try {
    const existing = await prisma.maintenanceRequest.findUnique({
      where: { id },
    });
    if (!existing) {
      return loggedJson(
        "PUT",
        `/api/requests/${id}`,
        { error: "That maintenance request doesn't exist." },
        404
      );
    }

    if (values.status === "Completed" && !values.vendorName) {
      return validationError("PUT", `/api/requests/${id}`, {
        vendorName: "A request can't be marked Completed without a vendor name.",
      });
    }

    if (values.status === "Completed" && values.cost === null) {
      return validationError("PUT", `/api/requests/${id}`, {
        cost: "A request can't be marked Completed without a cost. Enter 0 if the repair was free.",
      });
    }

    const updated = await prisma.maintenanceRequest.update({
      where: { id },
      data: {
        title: values.title,
        description: values.description,
        category: values.category,
        priority: values.priority,
        status: values.status,
        vendorName: values.vendorName,
        cost: values.cost,
        completedAt:
          values.status === "Completed"
            ? (existing.completedAt ?? new Date())
            : null,
      },
    });
    const saved = await prisma.maintenanceRequest.findUnique({
      where: { id: updated.id },
      include: { unit: { include: { property: true } } },
    });
    return loggedJson(
      "PUT",
      `/api/requests/${id}`,
      { request: serializeRequest(saved!, true) },
      200
    );
  } catch {
    return loggedJson(
      "PUT",
      `/api/requests/${id}`,
      { error: "Something went wrong saving the request." },
      500
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: RequestRouteContext
) {
  const { id } = await params;
  if (unknownId(id)) {
    return loggedJson(
      "DELETE",
      `/api/requests/${id}`,
      { error: "That maintenance request doesn't exist." },
      404
    );
  }

  try {
    const existing = await prisma.maintenanceRequest.findUnique({
      where: { id },
    });
    if (!existing) {
      return loggedJson(
        "DELETE",
        `/api/requests/${id}`,
        { error: "That maintenance request doesn't exist." },
        404
      );
    }
    await prisma.maintenanceRequest.delete({ where: { id } });
    return loggedJson("DELETE", `/api/requests/${id}`, { id }, 200);
  } catch {
    return loggedJson(
      "DELETE",
      `/api/requests/${id}`,
      { error: "Something went wrong deleting the request." },
      500
    );
  }
}
