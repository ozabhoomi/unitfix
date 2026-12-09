import "dotenv/config";
import { prisma } from "../lib/prisma";

const properties = [
  {
    name: "Maple Court Duplex",
    address: "42 Maple Ct, San Jose, CA 95110",
    units: [
      { label: "1A", tenantName: "Dana Whitfield", tenantPhone: "408-555-0142" },
      { label: "1B", tenantName: "Marcus Lee", tenantPhone: "408-555-0177" },
      { label: "2A", tenantName: null, tenantPhone: null },
    ],
    requests: [
      {
        unitLabel: "1A",
        title: "Kitchen faucet dripping",
        description: "Constant drip even when the handle is fully closed.",
        category: "Plumbing" as const,
        priority: "Medium" as const,
        status: "Open" as const,
      },
      {
        unitLabel: "1A",
        title: "Water heater leaking from the base",
        description: "Tenant reports a puddle under the garage water heater.",
        category: "Plumbing" as const,
        priority: "Urgent" as const,
        status: "Scheduled" as const,
        vendorName: "Bay Area Plumbing Co.",
      },
      {
        unitLabel: "1B",
        title: "Bedroom outlet sparking",
        description: "Outlet on the north wall sparked when a lamp was plugged in.",
        category: "Electrical" as const,
        priority: "Urgent" as const,
        status: "Completed" as const,
        vendorName: "Amp & Volt Electric",
        cost: "240.00",
      },
      {
        unitLabel: "2A",
        title: "Oven not heating past 250F",
        description: null,
        category: "Appliance" as const,
        priority: "Medium" as const,
        status: "Completed" as const,
        vendorName: "San Jose Appliance Repair",
        cost: "175.50",
      },
    ],
  },
  {
    name: "Oak Street Fourplex",
    address: "118 Oak St, Santa Clara, CA 95050",
    units: [
      { label: "A", tenantName: "Priya Raman", tenantPhone: "669-555-0128" },
      { label: "B", tenantName: "Joe Castellano", tenantPhone: null },
    ],
    requests: [
      {
        unitLabel: "A",
        title: "AC blowing warm air",
        description: "Thermostat set to 72 but the air never gets cold.",
        category: "Appliance" as const,
        priority: "Medium" as const,
        status: "Open" as const,
      },
      {
        unitLabel: "B",
        title: "Rekey after move-out",
        description: "Previous tenant did not return the copy they made.",
        category: "Other" as const,
        priority: "Low" as const,
        status: "Completed" as const,
        vendorName: "QuickKey Locksmith",
        cost: "95.00",
      },
    ],
  },
  {
    name: "Willow Lane Cottage",
    address: "7 Willow Ln, Campbell, CA 95008",
    units: [],
    requests: [],
  },
];

async function main() {
  const propertyCount = await prisma.property.count();
  if (propertyCount > 0) {
    console.log(
      `Properties table not empty (${propertyCount} properties); skipping seed.`
    );
    return;
  }

  for (const data of properties) {
    const { units, requests, ...property } = data;
    await prisma.property.create({
      data: {
        ...property,
        units: {
          create: units.map((unit) => ({
            ...unit,
            requests: {
              create: requests
                .filter((request) => request.unitLabel === unit.label)
                .map(({ unitLabel: _label, ...request }) => ({
                  ...request,
                  completedAt:
                    request.status === "Completed" ? new Date() : null,
                })),
            },
          })),
        },
      },
    });
  }

  console.log(
    `Seeded ${properties.length} properties, ${properties.reduce((n, p) => n + p.units.length, 0)} units, and 6 maintenance requests.`
  );
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
