import { loggedJson, readJsonBody, validationError } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { serializeUnit } from "@/lib/serialize";
import { UUID_PATTERN, validateUnit } from "@/lib/validate";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const propertyId = searchParams.get("propertyId");

  if (propertyId !== null && !UUID_PATTERN.test(propertyId)) {
    return loggedJson(
      "GET",
      "/api/units",
      { error: "The propertyId filter must be a valid id." },
      400
    );
  }

  try {
    const units = await prisma.unit.findMany({
      where: propertyId ? { propertyId } : undefined,
      orderBy: { label: "asc" },
      include: { property: true },
    });
    return loggedJson(
      "GET",
      "/api/units",
      { units: units.map((unit) => serializeUnit(unit, true)) },
      200,
      { "Cache-Control": "no-store" }
    );
  } catch {
    return loggedJson(
      "GET",
      "/api/units",
      { error: "Something went wrong loading units." },
      500
    );
  }
}

export async function POST(request: Request) {
  const body = await readJsonBody(request);
  if (!body) {
    return loggedJson(
      "POST",
      "/api/units",
      { error: "Request body must be valid JSON." },
      400
    );
  }

  const { errors, values } = validateUnit(body);

  const propertyId =
    typeof body.propertyId === "string" ? body.propertyId.trim() : "";
  if (!UUID_PATTERN.test(propertyId)) {
    errors.propertyId = "That property doesn't exist.";
  }

  if (Object.keys(errors).length > 0) {
    return validationError("POST", "/api/units", errors);
  }

  try {
    const property = await prisma.property.findUnique({
      where: { id: propertyId },
    });
    if (!property) {
      return validationError("POST", "/api/units", {
        propertyId: "That property doesn't exist.",
      });
    }
    const unit = await prisma.unit.create({
      data: { ...values, propertyId },
    });
    return loggedJson("POST", "/api/units", { unit: serializeUnit(unit) }, 201);
  } catch {
    return loggedJson(
      "POST",
      "/api/units",
      { error: "Something went wrong saving the unit." },
      500
    );
  }
}
