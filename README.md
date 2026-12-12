# UnitFix

UnitFix is a maintenance request tracker for small landlords — people with a
few properties and roughly 2–50 units. Most small landlords track repairs
through texts and memory: requests get lost, and nobody knows what repairs
cost. UnitFix replaces that with a dashboard and a simple workflow — log a
request for a unit, schedule a vendor, mark it completed with a cost, and see
the total repair spend per property.

Built with [Next.js](https://nextjs.org) (App Router) + TypeScript,
Tailwind CSS, [Prisma](https://www.prisma.io), and PostgreSQL. The app and the
database run with Docker Compose. Released under the [MIT License](LICENSE).

## Intended users

A single landlord (or a small family operation) managing a handful of
properties. No team features, no login, no notifications — just a clear place
to track what is broken, who is fixing it, and what it cost.

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | Next.js 16 App Router, React 19 client components, Tailwind CSS v4 |
| API | Next.js route handlers under `app/api/**` (the browser never talks to the database directly) |
| Database access | Prisma 7 client with the `@prisma/adapter-pg` driver adapter ([lib/prisma.ts](lib/prisma.ts)) |
| Database | PostgreSQL 17 in Docker with a persistent named volume |
| Tooling | TypeScript, ESLint, Prisma Migrate, Prisma Studio, tsx (seed) |

## Getting started with Docker Compose

Prerequisite: [Docker Desktop](https://www.docker.com/products/docker-desktop/)
with Compose. Node.js 22 is only needed for local development and `npx prisma`
commands.

From a fresh checkout, no `.env` is needed for this path — compose provides
its own connection string:

```bash
docker compose up --build -d   # build images, start db, migrate + seed, start app
docker compose ps              # wait until app and db show (healthy)
```

Then open [http://localhost:3001](http://localhost:3001).

On every `up`, a one-shot `migrate` service runs before the app starts:

1. `npx prisma migrate deploy` — applies migrations that are not yet in the
   database (the migration files are committed, so a fresh volume builds the
   schema from scratch)
2. `npx prisma db seed` — seeds sample data, but **only when the Property
   table is empty**; every later start logs `skipping seed.`, so restarting
   never duplicates data

Stop, restart, wipe, and logs:

```bash
docker compose down            # stop everything; the volume survives
docker compose up -d           # start again; migrations re-run (no-op), seed skips
docker compose restart app     # bounce just the Next server
docker compose down -v         # stop and delete the volume (all data is gone)
docker compose logs -f         # follow all services
docker compose logs -f app     # just the Next server
docker compose logs migrate    # migration + seed output
```

## Local development

```bash
cp .env.example .env           # local DATABASE_URL (localhost:5433)
docker compose up -d db        # just the database
npm install                    # also runs prisma generate (postinstall)
npx prisma migrate deploy      # apply the committed migrations
npx prisma db seed             # seed; skipped unless the Property table is empty
npm run dev                    # dev server on http://localhost:3001
```

```bash
npx prisma migrate dev         # create a new migration after editing schema.prisma (local only)
npx prisma studio              # browse the database in a GUI (prints its local URL)
npm run build                  # production build
npm run lint                   # run ESLint
```

## Environment variables

Copy [.env.example](.env.example) to `.env` for local development. Only
`DATABASE_URL` lives in `.env`; the Postgres variables are set in
[docker-compose.yml](docker-compose.yml) for the `db` service, and compose
services get their `DATABASE_URL` pointing at the `db` service name instead of
`localhost`.

| Variable | Safe example value | Used by | Purpose |
| --- | --- | --- | --- |
| `DATABASE_URL` | `postgresql://unitfix:unitfix@localhost:5433/unitfix?schema=public` | Prisma CLI, Prisma client | Connection string. Compose services use `db:5432` instead of `localhost:5433`. |
| `POSTGRES_USER` | `unitfix` | `db` service | Database superuser created on first boot |
| `POSTGRES_PASSWORD` | `unitfix` | `db` service | Password for that user |
| `POSTGRES_DB` | `unitfix` | `db` service | Database created on first boot |

These example credentials are for local use only; change them before exposing
the app anywhere real.

## URLs

| URL | What |
| --- | --- |
| `http://localhost:3001` | The app (dashboard) |
| `http://localhost:3001/properties` | Properties list |
| `http://localhost:3001/requests` | All requests with filters |
| `http://localhost:3001/api/properties`, `/api/units`, `/api/requests` | REST API |
| `localhost:5433` | PostgreSQL from the host (for `psql`, Prisma Studio) |

Inside the Docker network the database is `db:5432`; the host port is 5433 so
it never clashes with another Postgres on the machine.

## Data model

Three Prisma models in [prisma/schema.prisma](prisma/schema.prisma):

```mermaid
erDiagram
    PROPERTY ||--o{ UNIT : contains
    UNIT ||--o{ MAINTENANCE_REQUEST : contains

    PROPERTY {
        string id PK "uuid"
        string name "required, max 120"
        string address "required, max 200"
        datetime createdAt
    }
    UNIT {
        string id PK "uuid"
        string propertyId FK "onDelete: Restrict"
        string label "required, max 20"
        string tenantName "optional, max 80"
        string tenantPhone "optional, max 40"
    }
    MAINTENANCE_REQUEST {
        string id PK "uuid"
        string unitId FK "onDelete: Restrict"
        string title "required, max 120"
        string description "optional, max 1000"
        enum category "Plumbing | Electrical | Appliance | Other"
        enum priority "Low | Medium | Urgent"
        enum status "Open | Scheduled | Completed"
        string vendorName "optional, max 120"
        decimal cost "optional, 10,2, >= 0"
        datetime createdAt
        datetime completedAt "set by the server"
    }
```

- A **Property** contains **Units**; a **Unit** receives **Maintenance
  Requests** (one-to-many each).
- Both foreign keys use `onDelete: Restrict` — but the API checks children
  first and returns `409` with a clear message, so the database restriction is
  only a safety net.
- `completedAt` is managed by the server: set when a request moves to
  Completed, cleared when it is reopened.

**Where this lives in the code:** the diagram mirrors
[prisma/schema.prisma](prisma/schema.prisma) model-for-model (same fields,
enums, and `@relation(onDelete: Restrict)` definitions);
[prisma/migrations/20261209235100_init/migration.sql](prisma/migrations/20261209235100_init/migration.sql)
is the SQL it compiles to; [lib/validate.ts](lib/validate.ts) holds the field
limits and enum lists the diagram annotates.

## Architecture

```mermaid
flowchart LR
    subgraph browser["Browser"]
        UI["React client pages\napp/page.tsx,\napp/properties/**,\napp/requests/**\n+ components/*"]
    end
    subgraph container["unitfix-app (node:22-alpine, standalone build)"]
        API["Next.js route handlers\napp/api/properties, app/api/units,\napp/api/requests (GET/POST/PUT/DELETE)"]
        VALID["lib/validate.ts\nlib/api.ts\nlib/serialize.ts"]
        PRISMA["Prisma client\nlib/prisma.ts + @prisma/adapter-pg\ngenerated to lib/generated/prisma"]
    end
    subgraph compose["docker-compose.yml"]
        DB[("unitfix-db\npostgres:17-alpine\nvolume: unitfix-pgdata")]
        MIGRATE["one-shot: unitfix-migrate\nprisma migrate deploy\n+ db seed (empty-DB gated)"]
    end
    UI -- "fetch JSON (lib/client.ts)" --> API
    API --> VALID
    API --> PRISMA
    PRISMA -- "port 5432, service name db" --> DB
    MIGRATE --> DB
```

- The browser only ever calls the REST API; Prisma is imported nowhere outside
  `app/api/**`, `lib/prisma.ts`, and `prisma/seed.ts`.
- The `migrate` one-shot container waits for the db's `pg_isready` healthcheck;
  the app container waits for `migrate` to finish successfully.
- `unitfix-pgdata` is a named volume, so data survives restarts and rebuilds.

**Where this lives in the code:** the browser box is `app/` pages +
`components/` (all data fetching goes through
[lib/client.ts](lib/client.ts)); the API box is the six route files under
`app/api/` with [lib/validate.ts](lib/validate.ts) (validation),
[lib/api.ts](lib/api.ts) (error envelope + logging), and
[lib/serialize.ts](lib/serialize.ts) (JSON shapes); the Prisma box is
[lib/prisma.ts](lib/prisma.ts); the database and one-shot migrate boxes are
the `db` and `migrate` services in [docker-compose.yml](docker-compose.yml),
built by [Dockerfile](Dockerfile) (deps → tools → build → run stages).

## Workflows, step by step

**Workflow 1 — log a request for a unit:**

1. Open [http://localhost:3001](http://localhost:3001) and press
   **+ New request** (or open a property and use **New request** on one of its
   units).
2. Pick the unit, enter a title, description (optional), category, and
   priority, then **Create request**.
3. The request appears immediately in the **Open** column of the dashboard
   workflow board — and in **Needs attention** as well if its priority is
   Urgent — plus on the Requests page and under its unit on the property page.

**Workflow 2 — vendor, schedule, complete, cost:**

1. Click any request title (dashboard, property page, or Requests page) to
   open its detail page.
2. In **Edit request**, set a vendor name and move **Status** to
   `Scheduled` — save. The request moves to the Scheduled column of the
   dashboard workflow board (and out of Needs attention once completed).
3. Move **Status** to `Completed` and enter a cost, then save. The completed
   date is set, and the property page's **repair spend** goes up by that cost.
4. Completing requires **both a vendor name and a cost** (0 is allowed);
   the error appears next to the missing field and nothing is saved.
5. To reopen, set the status back to `Open` or `Scheduled` — the completed
   date is cleared.

## Validation rules

All enforced server-side in [lib/validate.ts](lib/validate.ts) and the route
handlers; every error uses the same JSON shape
(`{"error": "...", "fields": {"field": "message"}}`) with messages meant to be
shown to the user.

| Rule | Behavior |
| --- | --- |
| Title, unit, category, priority required | Missing or whitespace-only values → `400` with a field error |
| Whitespace | Trimmed on every text field before validation and saving |
| Text length limits | name 120, address 200, label 20, tenant name 80, tenant phone 40, title 120, description 1000, vendor 120 — over the limit → `400` |
| Enums | category ∈ Plumbing/Electrical/Appliance/Other, priority ∈ Low/Medium/Urgent, status ∈ Open/Scheduled/Completed — anything else → `400` |
| Cost | Must be a number ≥ 0 (a numeric string like `"120.50"` works); negative or non-numeric → `400`; rounded to 2 decimals |
| Completing requires a vendor | Status Completed without a vendor name → `400` on the vendor field |
| **Completing requires a cost** | Status Completed without a cost → `400` on the cost field; **0 is allowed** |
| Reopening | Moving a Completed request back to Open/Scheduled clears `completedAt` |
| Blocked deletes | Deleting a property with units, or a unit with requests → `409` with the child count ("…Delete those units first.") |
| Unknown or malformed ids | `404` (uuid format is checked before any query) — bad input never produces a `500` |

## Testing

A full request/response matrix (32 cases, including the cost rule, blocked
deletes, filters, and malformed ids) lives in
[docs/TESTING.md](docs/TESTING.md), together with the fresh-start and
persistence test results.

## Known limits

- **No login.** Anyone with the URL can read and change everything.
- **Single user.** No roles, no team features, no notifications, no file
  uploads.
- **Example credentials are for local use only.** The `unitfix`/`unitfix`
  Postgres credentials in compose and `.env.example` are fine on a laptop, not
  on a server.
- **No units moving between properties, and no requests moving between
  units.** Delete and recreate instead.
