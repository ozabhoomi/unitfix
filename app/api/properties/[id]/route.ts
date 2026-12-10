import { loggedJson, readJsonBody, unknownId, validationError } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { serializeProperty } from "@/lib/serialize";
import { validateProperty } from "@/lib/validate";

type PropertyRouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: PropertyRouteContext) {
  const { id } = await params;
  if (unknownId(id)) {
    return loggedJson(
      "GET",
      `/api/properties/${id}`,
      { error: "That property doesn't exist." },
      404
    );
  }

  try {
    const property = await prisma.property.findUnique({
      where: { id },
      include: {
        units: {
          orderBy: { label: "asc" },
          include: { requests: { orderBy: { createdAt: "desc" } } },
        },
      },
    });
    if (!property) {
      return loggedJson(
        "GET",
        `/api/properties/${id}`,
        { error: "That property doesn't exist." },
        404
      );
    }
    return loggedJson(
      "GET",
      `/api/properties/${id}`,
      { property: serializeProperty(property, true) },
      200
    );
  } catch {
    return loggedJson(
      "GET",
      `/api/properties/${id}`,
      { error: "Something went wrong loading the property." },
      500
    );
  }
}

export async function PUT(request: Request, { params }: PropertyRouteContext) {
  const { id } = await params;
  if (unknownId(id)) {
    return loggedJson(
      "PUT",
      `/api/properties/${id}`,
      { error: "That property doesn't exist." },
      404
    );
  }

  const body = await readJsonBody(request);
  if (!body) {
    return loggedJson(
      "PUT",
      `/api/properties/${id}`,
      { error: "Request body must be valid JSON." },
      400
    );
  }

  const { errors, values } = validateProperty(body);
  if (Object.keys(errors).length > 0) {
    return validationError("PUT", `/api/properties/${id}`, errors);
  }

  try {
    const existing = await prisma.property.findUnique({ where: { id } });
    if (!existing) {
      return loggedJson(
        "PUT",
        `/api/properties/${id}`,
        { error: "That property doesn't exist." },
        404
      );
    }
    const property = await prisma.property.update({
      where: { id },
      data: values,
    });
    return loggedJson(
      "PUT",
      `/api/properties/${id}`,
      { property: serializeProperty(property) },
      200
    );
  } catch {
    return loggedJson(
      "PUT",
      `/api/properties/${id}`,
      { error: "Something went wrong saving the property." },
      500
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: PropertyRouteContext
) {
  const { id } = await params;
  if (unknownId(id)) {
    return loggedJson(
      "DELETE",
      `/api/properties/${id}`,
      { error: "That property doesn't exist." },
      404
    );
  }

  try {
    const property = await prisma.property.findUnique({
      where: { id },
      include: { units: { select: { id: true } } },
    });
    if (!property) {
      return loggedJson(
        "DELETE",
        `/api/properties/${id}`,
        { error: "That property doesn't exist." },
        404
      );
    }
    if (property.units.length > 0) {
      const count = property.units.length;
      return loggedJson(
        "DELETE",
        `/api/properties/${id}`,
        {
          error: `"${property.name}" still has ${count} ${count === 1 ? "unit" : "units"} under it. Delete or move those units first.`,
        },
        409
      );
    }
    await prisma.property.delete({ where: { id } });
    return loggedJson("DELETE", `/api/properties/${id}`, { id }, 200);
  } catch {
    return loggedJson(
      "DELETE",
      `/api/properties/${id}`,
      { error: "Something went wrong deleting the property." },
      500
    );
  }
}
