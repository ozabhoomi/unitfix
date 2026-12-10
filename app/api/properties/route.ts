import { loggedJson, readJsonBody, validationError } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { serializeProperty } from "@/lib/serialize";
import { validateProperty } from "@/lib/validate";

export async function GET() {
  try {
    const properties = await prisma.property.findMany({
      orderBy: { createdAt: "asc" },
      include: {
        units: {
          orderBy: { label: "asc" },
          include: { requests: { orderBy: { createdAt: "desc" } } },
        },
      },
    });
    return loggedJson(
      "GET",
      "/api/properties",
      { properties: properties.map((property) => serializeProperty(property, true)) },
      200,
      { "Cache-Control": "no-store" }
    );
  } catch {
    return loggedJson(
      "GET",
      "/api/properties",
      { error: "Something went wrong loading properties." },
      500
    );
  }
}

export async function POST(request: Request) {
  const body = await readJsonBody(request);
  if (!body) {
    return loggedJson(
      "POST",
      "/api/properties",
      { error: "Request body must be valid JSON." },
      400
    );
  }

  const { errors, values } = validateProperty(body);
  if (Object.keys(errors).length > 0) {
    return validationError("POST", "/api/properties", errors);
  }

  try {
    const property = await prisma.property.create({ data: values });
    return loggedJson(
      "POST",
      "/api/properties",
      { property: serializeProperty(property) },
      201
    );
  } catch {
    return loggedJson(
      "POST",
      "/api/properties",
      { error: "Something went wrong saving the property." },
      500
    );
  }
}
