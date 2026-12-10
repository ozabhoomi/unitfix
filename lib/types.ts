export type PropertyRow = {
  id: string;
  name: string;
  address: string;
  createdAt: string;
  unitCount: number;
  openRequests: number;
  totalSpend: number;
  units?: UnitRow[];
};

export type UnitRow = {
  id: string;
  propertyId: string;
  label: string;
  tenantName: string | null;
  tenantPhone: string | null;
  property?: PropertyRow;
  requests?: RequestRow[];
};

export type RequestRow = {
  id: string;
  unitId: string;
  title: string;
  description: string | null;
  category: string;
  priority: string;
  status: string;
  vendorName: string | null;
  cost: number | null;
  createdAt: string;
  completedAt: string | null;
  unit?: UnitRow;
};

export const CATEGORIES = ["Plumbing", "Electrical", "Appliance", "Other"];
export const PRIORITIES = ["Low", "Medium", "Urgent"];
export const STATUSES = ["Open", "Scheduled", "Completed"];
