# API test results

Last full run: 2026-12-11, against the Docker Compose stack
(`docker compose up --build -d`, app on `http://localhost:3001`, clean seed data).

How to reproduce: start the stack, wait for both containers to be healthy, then
run the same requests below against `localhost:3001` (curl, or a small Node
script using `fetch` — the table was produced that way).

## Fresh-start test

`docker compose down -v`, then `docker compose up --build -d`:

- `unitfix-migrate` log: `Applying migration 20261209235100_init` then
  `Seeded 3 properties, 5 units, and 6 maintenance requests.`
- `GET /` → `200`; database counts: properties=3, units=5, requests=6.

## Persistence test

Created "Persistence Check Property" through `POST /api/properties` (201),
ran `docker compose down` **without** `-v`, started again with
`docker compose up -d`. Migrate logs: `No pending migrations to apply.` and
`Properties table not empty (4 properties); skipping seed.` The property was
still readable by id (`200`). The test record was removed afterwards.

## Endpoint and rule matrix

| # | Case | Expected | Actual | Result |
| --- | --- | --- | --- | --- |
| 1 | POST /api/properties — valid (whitespace trimmed) | 201 | 201, name="Curl Test House" | PASS |
| 2 | POST /api/units — valid | 201 | 201, tenant="Test Tenant" | PASS |
| 3 | POST /api/requests — valid, includes unit + property | 201 | 201, unit.property=Maple Court Duplex | PASS |
| 4 | GET /api/properties — list with totals | 200 | 200, count=4 | PASS |
| 5 | GET /api/properties/[id] — units, requests, spend | 200 | 200, spend=415.5 | PASS |
| 6 | GET /api/units/[id] | 200 | 200 | PASS |
| 7 | GET /api/requests/[id] — with unit + property | 200 | 200, unit=1A | PASS |
| 8 | GET /api/requests?status=&category= | 200 | 200, count=2 | PASS |
| 9 | GET /api/requests?propertyId= | 200 | 200, count=2 | PASS |
| 10 | PUT /api/properties/[id] | 200 | 200 | PASS |
| 11 | PUT /api/units/[id] | 200 | 200 | PASS |
| 12 | PUT request → Scheduled with vendor | 200 | 200, completedAt=null | PASS |
| 13 | PUT request → Completed without vendor | 400 | 400, "A request can't be marked Completed without a vendor name." | PASS |
| 14 | PUT request → Completed without cost (new rule) | 400 | 400, "A request can't be marked Completed without a cost. Enter 0 if the repair was free." | PASS |
| 15 | PUT request → Completed with cost 0 (allowed) | 200 | 200, cost=0 | PASS |
| 16 | PUT request → reopen clears completedAt | 200 | 200, completedAt=null | PASS |
| 17 | POST request with negative cost | 400 | 400, "Cost must be a number that is 0 or more." | PASS |
| 18 | POST request with invalid category | 400 | 400, "Category must be one of: Plumbing, Electrical, Appliance, Other." | PASS |
| 19 | POST request with title of only spaces | 400 | 400, "Title can't be blank." | PASS |
| 20 | DELETE property that still has units | 409 | 409, ""Maple Court Duplex" still has 3 units under it. Delete those units first." | PASS |
| 21 | DELETE unit that still has requests (2 seed + 1 test) | 409 | 409, "Unit 1A still has 3 maintenance requests under it. Delete those requests first." | PASS |
| 22 | GET property with unknown uuid | 404 | 404 | PASS |
| 23 | GET property with malformed id | 404 | 404 | PASS |
| 24 | PUT request with malformed id | 404 | 404 | PASS |
| 25 | POST unit with unknown property | 400 | 400 | PASS |
| 26 | GET requests with invalid filter value | 400 | 400 | PASS |
| 27 | POST properties with malformed JSON body | 400 | 400 | PASS |
| 28 | POST properties with over-limit text | 400 | 400 | PASS |
| 29 | DELETE request | 200 | 200 | PASS |
| 30 | DELETE unit with no requests | 200 | 200 | PASS |
| 31 | DELETE property with no units | 200 | 200 | PASS |
| 32 | Final state back to clean seed | 200 | 200, properties=3 | PASS |

All 32 cases passed.

## Error envelope

Every error response uses one shape: `{"error": "<human-readable message>"}`
plus `"fields": {"<field>": "<message>"}` when the problem belongs to specific
form fields. Nothing a client sends can produce a 500 — malformed and unknown
ids return 404, invalid input returns 400, blocked deletes return 409. A 500
is reserved for genuine database failures.

## Notes

- Case 21 lists 3 requests because the test's own request (case 3) was still
  on that unit when the delete was attempted — the API count was correct.
- After the run the database was back to clean seed data (3 properties,
  5 units, 6 requests).
