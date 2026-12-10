import { loggedJson, readJsonBody, unknownId, validationError } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { serializeUnit } from "@/lib/serialize";
import { validateUnit } from "@/lib/validate";

type UnitRouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: UnitRouteContext) {
  const { id } = await params;
  if (unknownId(id)) {
    return loggedJson(
      "GET",
      `/api/units/${id}`,
      { error: "That unit doesn't exist." },
      404
    );
  }

  try {
    const unit = await prisma.unit.findUnique({
      where: { id },
      include: {
        property: true,
        requests: { orderBy: { createdAt: "desc" } },
      },
    });
    if (!unit) {
      return loggedJson(
        "GET",
        `/api/units/${id}`,
        { error: "That unit doesn't exist." },
        404
      );
    }
    return loggedJson(
      "GET",
      `/api/units/${id}`,
      { unit: serializeUnit(unit, true) },
      200
    );
  } catch {
    return loggedJson(
      "GET",
      `/api/units/${id}`,
      { error: "Something went wrong loading the unit." },
      500
    );
  }
}

export async function PUT(request: Request, { params }: UnitRouteContext) {
  const { id } = await params;
  if (unknownId(id)) {
    return loggedJson(
      "PUT",
      `/api/units/${id}`,
      { error: "That unit doesn't exist." },
      404
    );
  }

  const body = await readJsonBody(request);
  if (!body) {
    return loggedJson(
      "PUT",
      `/api/units/${id}`,
      { error: "Request body must be valid JSON." },
      400
    );
  }

  const { errors, values } = validateUnit(body);
  if (Object.keys(errors).length > 0) {
    return validationError("PUT", `/api/units/${id}`, errors);
  }

  try {
    const existing = await prisma.unit.findUnique({ where: { id } });
    if (!existing) {
      return loggedJson(
        "PUT",
        `/api/units/${id}`,
        { error: "That unit doesn't exist." },
        404
      );
    }
    const unit = await prisma.unit.update({
      where: { id },
      data: values,
    });
    return loggedJson("PUT", `/api/units/${id}`, { unit: serializeUnit(unit) }, 200);
  } catch {
    return loggedJson(
      "PUT",
      `/api/units/${id}`,
      { error: "Something went wrong saving the unit." },
      500
    );
  }
}

export async function DELETE(_request: Request, { params }: UnitRouteContext) {
  const { id } = await params;
  if (unknownId(id)) {
    return loggedJson(
      "DELETE",
      `/api/units/${id}`,
      { error: "That unit doesn't exist." },
      404
    );
  }

  try {
    const unit = await prisma.unit.findUnique({
      where: { id },
      include: { requests: { select: { id: true } } },
    });
    if (!unit) {
      return loggedJson(
        "DELETE",
        `/api/units/${id}`,
        { error: "That unit doesn't exist." },
        404
      );
    }
    if (unit.requests.length > 0) {
      const count = unit.requests.length;
      return loggedJson(
        "DELETE",
        `/api/units/${id}`,
        {
          error: `Unit ${unit.label} still has ${count} maintenance ${count === 1 ? "request" : "requests"} under it. Delete or move those requests first.`,
        },
        409
      );
    }
    await prisma.unit.delete({ where: { id } });
    return loggedJson("DELETE", `/api/units/${id}`, { id }, 200);
  } catch {
    return loggedJson(
      "DELETE",
      `/api/units/${id}`,
      { error: "Something went wrong deleting the unit." },
      500
    );
  }
}
