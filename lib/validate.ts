export const CATEGORIES = ["Plumbing", "Electrical", "Appliance", "Other"] as const;
export const PRIORITIES = ["Low", "Medium", "Urgent"] as const;
export const STATUSES = ["Open", "Scheduled", "Completed"] as const;

export type Category = (typeof CATEGORIES)[number];
export type Priority = (typeof PRIORITIES)[number];
export type Status = (typeof STATUSES)[number];

export const LIMITS = {
  name: 120,
  address: 200,
  label: 20,
  tenantName: 80,
  tenantPhone: 40,
  title: 120,
  description: 1000,
  vendorName: 120,
};

export const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const MAX_COST = 99999999.99;

export type FieldErrors = Record<string, string>;

type FieldResult<T> = { ok: true; value: T } | { ok: false; message: string };

export function textField(
  value: unknown,
  field: string,
  max: number,
  required: boolean
): FieldResult<string | null> {
  const text = typeof value === "string" ? value.trim() : "";
  if (!text) {
    if (required) return { ok: false, message: `${field} can't be blank.` };
    return { ok: true, value: null };
  }
  if (text.length > max) {
    return {
      ok: false,
      message: `${field} must be ${max} characters or fewer.`,
    };
  }
  return { ok: true, value: text };
}

export function enumField<T extends string>(
  value: unknown,
  field: string,
  allowed: readonly T[],
  required: boolean
): FieldResult<T | null> {
  if (
    value === undefined ||
    value === null ||
    (typeof value === "string" && value.trim() === "")
  ) {
    if (required) return { ok: false, message: `${field} can't be blank.` };
    return { ok: true, value: null };
  }
  const text = typeof value === "string" ? value.trim() : "";
  if (!(allowed as readonly string[]).includes(text)) {
    return {
      ok: false,
      message: `${field} must be one of: ${allowed.join(", ")}.`,
    };
  }
  return { ok: true, value: text as T };
}

export function costField(value: unknown): FieldResult<number | null> {
  if (value === undefined || value === null) return { ok: true, value: null };
  if (typeof value === "string" && value.trim() === "") {
    return { ok: true, value: null };
  }
  const num =
    typeof value === "number"
      ? value
      : typeof value === "string"
        ? Number(value.trim())
        : NaN;
  if (!Number.isFinite(num) || num < 0) {
    return { ok: false, message: "Cost must be a number that is 0 or more." };
  }
  if (num > MAX_COST) {
    return { ok: false, message: "Cost must be less than 100,000,000." };
  }
  return { ok: true, value: Math.round(num * 100) / 100 };
}

export type ValidationResult<T> = { errors: FieldErrors; values: T };

export type PropertyValues = { name: string; address: string };

export function validateProperty(
  body: Record<string, unknown>
): ValidationResult<PropertyValues> {
  const errors: FieldErrors = {};
  const name = textField(body.name, "Name", LIMITS.name, true);
  const address = textField(body.address, "Address", LIMITS.address, true);
  if (!name.ok) errors.name = name.message;
  if (!address.ok) errors.address = address.message;
  return {
    errors,
    values: {
      name: name.ok && name.value !== null ? name.value : "",
      address: address.ok && address.value !== null ? address.value : "",
    },
  };
}

export type UnitValues = {
  label: string;
  tenantName: string | null;
  tenantPhone: string | null;
};

export function validateUnit(
  body: Record<string, unknown>
): ValidationResult<UnitValues> {
  const errors: FieldErrors = {};
  const label = textField(body.label, "Unit label", LIMITS.label, true);
  const tenantName = textField(body.tenantName, "Tenant name", LIMITS.tenantName, false);
  const tenantPhone = textField(body.tenantPhone, "Tenant phone", LIMITS.tenantPhone, false);
  if (!label.ok) errors.label = label.message;
  if (!tenantName.ok) errors.tenantName = tenantName.message;
  if (!tenantPhone.ok) errors.tenantPhone = tenantPhone.message;
  return {
    errors,
    values: {
      label: label.ok && label.value !== null ? label.value : "",
      tenantName: tenantName.ok ? tenantName.value : null,
      tenantPhone: tenantPhone.ok ? tenantPhone.value : null,
    },
  };
}

export type RequestValues = {
  title: string;
  description: string | null;
  category: Category;
  priority: Priority;
  status?: Status;
  vendorName: string | null;
  cost: number | null;
};

function validateRequestFields(
  body: Record<string, unknown>,
  withStatus: boolean
): ValidationResult<RequestValues> {
  const errors: FieldErrors = {};

  const title = textField(body.title, "Title", LIMITS.title, true);
  const description = textField(body.description, "Description", LIMITS.description, false);
  const category = enumField(body.category, "Category", CATEGORIES, true);
  const priority = enumField(body.priority, "Priority", PRIORITIES, true);
  const vendorName = textField(body.vendorName, "Vendor name", LIMITS.vendorName, false);
  const cost = costField(body.cost);
  const status = withStatus
    ? enumField(body.status, "Status", STATUSES, true)
    : null;

  if (!title.ok) errors.title = title.message;
  if (!description.ok) errors.description = description.message;
  if (!category.ok) errors.category = category.message;
  if (!priority.ok) errors.priority = priority.message;
  if (!vendorName.ok) errors.vendorName = vendorName.message;
  if (!cost.ok) errors.cost = cost.message;
  if (status && !status.ok) errors.status = status.message;

  return {
    errors,
    values: {
      title: title.ok && title.value !== null ? title.value : "",
      description: description.ok ? description.value : null,
      category: category.ok && category.value !== null ? category.value : ("" as Category),
      priority: priority.ok && priority.value !== null ? priority.value : ("" as Priority),
      ...(status && status.ok && status.value !== null
        ? { status: status.value }
        : {}),
      vendorName: vendorName.ok ? vendorName.value : null,
      cost: cost.ok ? cost.value : null,
    },
  };
}

export function validateRequestCreate(
  body: Record<string, unknown>
): ValidationResult<Omit<RequestValues, "status">> {
  const { errors, values } = validateRequestFields(body, false);
  return { errors, values };
}

export function validateRequestUpdate(
  body: Record<string, unknown>
): ValidationResult<RequestValues> {
  return validateRequestFields(body, true);
}
