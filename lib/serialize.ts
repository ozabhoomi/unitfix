import type {
  MaintenanceRequest,
  Property,
  Unit,
} from "./generated/prisma/client";

type RequestWithUnit = MaintenanceRequest & {
  unit: Unit & { property: Property };
};

type UnitWithRequests = Unit & { requests: MaintenanceRequest[] };

type PropertyWithUnits = Property & { units: UnitWithRequests[] };

export type SerializedRequest = {
  id: string;
  unitId: string;
  title: string;
  description: string | null;
  category: string;
  priority: string;
  status: string;
  vendorName: string | null;
  cost: number | null;
  createdAt: Date;
  completedAt: Date | null;
  unit?: SerializedUnit;
};

export type SerializedUnit = {
  id: string;
  propertyId: string;
  label: string;
  tenantName: string | null;
  tenantPhone: string | null;
  property?: SerializedProperty;
  requests?: SerializedRequest[];
};

export type SerializedProperty = {
  id: string;
  name: string;
  address: string;
  createdAt: Date;
  unitCount: number;
  openRequests: number;
  totalSpend: number;
  units?: SerializedUnit[];
};

export function serializeRequest(request: MaintenanceRequest): SerializedRequest;
export function serializeRequest(
  request: RequestWithUnit,
  includeUnit: true
): SerializedRequest;
export function serializeRequest(
  request: MaintenanceRequest | RequestWithUnit,
  includeUnit?: boolean
): SerializedRequest {
  const base: SerializedRequest = {
    id: request.id,
    unitId: request.unitId,
    title: request.title,
    description: request.description,
    category: request.category,
    priority: request.priority,
    status: request.status,
    vendorName: request.vendorName,
    cost: request.cost === null ? null : Number(request.cost),
    createdAt: request.createdAt,
    completedAt: request.completedAt,
  };
  if (includeUnit && "unit" in request) {
    base.unit = serializeUnit(request.unit, true);
  }
  return base;
}

export function serializeUnit(unit: Unit): SerializedUnit;
export function serializeUnit(
  unit: UnitWithRequests | (Unit & { property: Property }),
  includeProperty: true
): SerializedUnit;
export function serializeUnit(
  unit: Unit | UnitWithRequests | (Unit & { property: Property }),
  includeProperty?: boolean
): SerializedUnit {
  const base: SerializedUnit = {
    id: unit.id,
    propertyId: unit.propertyId,
    label: unit.label,
    tenantName: unit.tenantName,
    tenantPhone: unit.tenantPhone,
  };
  if (includeProperty && "property" in unit) {
    base.property = serializeProperty(unit.property);
  }
  return base;
}

export function serializeProperty(property: Property): SerializedProperty;
export function serializeProperty(
  property: PropertyWithUnits,
  includeUnits: true
): SerializedProperty;
export function serializeProperty(
  property: Property | PropertyWithUnits,
  includeUnits?: boolean
): SerializedProperty {
  const units = "units" in property ? property.units : [];
  const base: SerializedProperty = {
    id: property.id,
    name: property.name,
    address: property.address,
    createdAt: property.createdAt,
    unitCount: units.length,
    openRequests: units.reduce(
      (count, unit) =>
        count + unit.requests.filter((r) => r.status === "Open").length,
      0
    ),
    totalSpend:
      Math.round(
        units.reduce(
          (sum, unit) =>
            sum +
            unit.requests.reduce(
              (s, r) => s + (r.cost ? Number(r.cost) : 0),
              0
            ),
          0
        ) * 100
      ) / 100,
  };
  if (includeUnits) {
    base.units = units.map((unit) => ({
      ...serializeUnit(unit),
      requests: unit.requests.map((request) => serializeRequest(request)),
    }));
  }
  return base;
}
