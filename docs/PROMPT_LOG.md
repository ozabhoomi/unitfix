# UnitFix: Prompt Log and Critique

This log lists every prompt I sent to the Viber Coding Agent while building UnitFix, in order, with what Viber did in response and my own critique of each prompt. 

## Scope note

This log covers the 11 UnitFix prompts in the exported Viber session. The git history also contains two design commits, `bab3376` (dashboard rework) and `5f16fee` (design applied to the Properties, Requests and detail pages), that were not produced by any prompt in this export, so no prompt is listed for them. The README and `docs/TESTING.md` were written in the last two prompts and describe the final version.

## Timeline

 What I asked for | Commit |
 --- | --- |
 Concept, stack, models, rules, and a plan before any code | none (plan only) |
 Plan approval with six specific changes | `593768e` |
 Step 1 review, GitHub remote, and Prisma schema, migration and seed | `ff1ca59` |
 Docker Compose: app, migrate service, persistence | `593ce15` |
 Steps 4 and 5: validation helpers and the full API | `e777a41` |
 Fix delete message, then steps 6 and 7: UI shell and workflow 1 | `fb8da14` |
 Steps 8 and 9: request detail page and filters (workflow 2) | `9ee332b` |
 UX fixes, new cost rule, and first dashboard redesign | `56e0f71` |
 Dashboard redesign, round 2 | none in this session (see scope note) |
 Step 10: verification, testing document, README and diagrams | `6b96903` |
 README correction | `9ee2672` |

---

## Prompt 1: Concept, stack, models, rules, and a plan before any code

**Prompt**

```text
I want to build an app called UnitFix. Its a maintenance request tracker for small landlords, people with a few properties and maybe 2-50 units. Right now, most of them track repairs through texts and memory, so requests get lost and they don't know what they've spent on repairs. 

Stack: Next.js with TypeScript, Prisma, and PostgreSQL. The app and database should both run with Docker Compose, and Postgres needs a persistant volume so data survives restarts. The frontend should never talk to the database directly. Everything goes through Next.js API routes that use Prisma. 

Data models: 
Property: name, Address
Unit: belongs to a property; unit label, optional tenant name and phone
MaintenanceRequest: belongs to a unit; title, description, category (Plumbing, Electrical, Appliance, Other), priority (Low, Medium, Urgent), status (Open, Scheduled, Completed), optional vendor name, optional cost, created date, completed date

Main workflows: 
1. The landlord picks a unit and submits a new maintenance request. It shows up on the dashboard and on the property's page. 
2. The landlord adds a vendor, moves the request to Scheduled and then Completed, and enters the cost. The property page shows all its units with their requests and total repair spend. 

Rules: 
Title, Unit, Category, and Priority are required. 
Cost can't be negative
A request can't be marked Completed without a vendor name
A property or unit can't be deleted while it still has units or requests under it. Show a clear message instead. 

I also need full create, read, update, and delete for properties, units, and requests, along with clear success messages, error messages, and empty states. 
Keep it simple. No login, file uploads or notifications for now. 

Before writing any code, give me the folder structure, the list of API endpoints, and a step-by-step build plan. Wait for my approval before you start building.
```

**What Viber did:** Returned a build plan (data models, folder structure, API endpoints, 10 build steps) and wrote no code, as I asked.

**What worked**

- Starts with the problem and the user (small landlords, 2 to 50 units) before naming any technology.
- States the architecture rule up front: the UI never talks to the database, everything goes through API routes and Prisma.
- Lists models, fields, relationships and enum values, so the agent did not have to guess the domain.
- Writes the two workflows and the validation rules as behavior I can test later.
- Lists what is out of scope (login, uploads, notifications) and asks for a plan and approval before any code.

**What I would change**

- The plan had no screen for creating or editing units and no dedicated page for editing a request.
- It reused my portfolio project's conventions and did not set ports or container names, so I had to specify them.
- I said nothing about Git, commits or a separate repo, or about HTTP status codes and invalid input.

---

## Prompt 2: Plan approval with six specific changes


**Prompt**

```text
Your suggested plan looks good. Approving it with a few changes here:
1. Units should be created, edited, and deleted from the property detail page. 
2. Add a request detail/edit view so updating status, vendor, and cost is clear. This is my main demo workflow. 
3. Use different ports and names from my portfolio project so they don't clash (appn on 3001, db on 5433, unique volume and container names). 
4. Commit after each build step with a clear message. Set this up as its own Git Repo (not nested in portfolio), add an MIT license, and keep .env out og Git. I'll create a public GitHub repo called unitfix and give you the URL to push to. 
5. Let a Completed request be reopened, and clear completedAt when that happens. 
6. Invalid enum values, bad IDs, and overly long text should return 400 or 404, never 500. 

Go ahead with step 1.
```

**What Viber did:** Scaffolded Next.js as its own Git repo, added an MIT license, committed `.env.example` and ignored `.env`, and confirmed the repo is not nested in the portfolio repo.

**What worked**

- Approved the plan with six numbered changes instead of a plain "looks good".
- Each change closes a gap I found: unit management on the property page, a request detail/edit view, separate ports and names, a commit per step, reopening completed requests, and 400/404 instead of 500 for bad input.
- Told Viber my main demo workflow, so the request detail page got priority.

**What I would change**

- Changes 3 and 4 (ports, repo, commits) belonged in my first prompt.
- Item 4 mixes commit habits with repo and license setup. Separate items would have been easier to check.

---

## Prompt 3: Step 1 review, GitHub remote, and Prisma schema, migration and seed


**Prompt**

```text
Step 1 looks good. I created an empty public repo on Github: https://github.com/ozabhoomi/unitfix

Add it as the remote and push the first commit, and push again after each step from now on. Then go ahead with step 2. A few things I want: 
Commit the migration files so the database can be built from scratch on a fresh checkout. 
Make the seed safe to run more than once. Either it only seeds when the database is empty, or it doesn't create duplicates. 
Seed data should include requests in all three Statuses. (Open, Scheduled, and Completed), at least one completed request with a vendor and cost, one property with no units so I can show empty states and a successful delete. Add npm script for running migrations and seeding so I can document them in the README. 

When youre done tell me how to check that the tables and seed data actually exist.
```

**What Viber did:** Pushed to the new GitHub repo. Wrote the Prisma schema (3 models, 3 enums, Restrict foreign keys), a committed initial migration, an idempotent seed, npm scripts, and a database-only compose file. It ran the seed twice to show it skips when data exists.

**What worked**

- Asked for committed migrations so a fresh checkout can rebuild the database.
- Designed the seed for my demo: all three statuses, a completed request with vendor and cost, and one property with no units for empty-state and delete demos.
- Asked for npm scripts I could document and for steps to verify the tables myself.

**What I would change**

- I did not ask Viber to explain its schema choices (Restrict instead of cascade, enums instead of strings). I need to be able to explain these myself.
- I did not ask for realistic seed volume, so the demo data is small.

---

## Prompt 4: Docker Compose: app, migrate service, persistence


**Prompt**

```text
Checked the tables and seed data myself and everything looks good. Go ahead with step 3. 
A few things to get right herE:
1. Inside Dcoker the app should connect to the database using the service name on port 5432, not localhost:5433. Keep the .env for running outside the Docker and set the Docker connection string in the compose file. 
The app shouldn't start until the migrate service has finished successfully, and the migrate service shouldn't run until the database is healthy. The migrate service should use prisma migrate deploy and then seed only if the database is empty. 
The app should be reachable at http://localhost:3001. 

When its working, test two things and show me the results: 1. A fresh start: docker compose down -v then docker compose up --build. The app loads and the seed data is there. 
2. Persistence: add a test record, run docker compose down (without -v), bring it back up, and confirm the record is still there. Then commit and push
```

**What Viber did:** Wrote the Dockerfile and full compose file. The first build failed because `output: "standalone"` was missing from `next.config.ts`. Viber found the cause, fixed it, rebuilt, and ran both tests with output.

**What worked**

- Named the usual Docker mistake in advance: inside Compose the app must use the service name `db:5432`, not `localhost:5433`.
- Specified startup order (db healthy, then migrate, then app) and `prisma migrate deploy` instead of `migrate dev`.
- Required two tests with results shown: a fresh start with `down -v`, and a restart with `down` that keeps the volume.

**What I would change**

- The persistence test used a manual SQL insert because the API did not exist yet. I repeated it through the API in step 10.
- I did not ask for a test from a fresh clone at this point. I only did that at the end.

---

## Prompt 5: Steps 4 and 5: validation helpers and the full API

**Prompt**

```text
Everything checks out, and the app loads on 3001 for me. let's do steps 4 and 5 together: the shared validation helpders and then all the APi routes for properties, units, and requests. 

What I want from the API: 
- Every error comes back in the same JSON shape with a clear, human-readable message, since the UI will show these messages to the user. 
- Successful creates return 201, missing records return 404, bad input returns 400, and blocked deletes return 409. Nothing I send should cause a 500. 
- Trim whitespace on text fields, so a title of just spaces counts as empty. 
- Requests should include their unit and property in the response, and the property detail endpoint should include its units, their requests, and total spend. 

When you're done, test it with curl and show me a short table or results. Cover at least: creating each type, reading lists and single records, updating, deleting, a negative cost, completing a request without a vendor, deleting a property that still has units, deleting a unit that still has requests, an unknown ID, and an invalid category value. Then put the database back to clean seed data, commit, and push
```

**What Viber did:** Wrote the validators and the six route files, then ran a 30-case curl matrix. It fixed its own TypeScript narrowing errors by simplifying the validator return shape. One failing case was a wrong expectation in its own test script, and Viber said so instead of changing correct API behavior.

**What worked**

- One error format for every failure, with messages written for a user to read.
- Spelled out status codes: 201 on create, 400 bad input, 404 missing, 409 blocked delete, and no 500s.
- Trimmed whitespace, so a title of only spaces counts as empty.
- Listed the curl cases I wanted (negative cost, completing without a vendor, blocked deletes, unknown ID, invalid category) and a reset to clean seed data.

**What I would change**

- I combined two steps in one prompt, which made a long result to review.
- The 409 message said "Delete or move those units first", but units cannot be moved. I only caught that on the next review. I should have asked Viber to re-read its messages against my rules.

---

## Prompt 6: Fix delete message, then steps 6 and 7: UI shell and workflow 1

**Prompt**

```text
Resulkts look good. I ran a couple of the curl tests myself and they match. One fix: the blocked-delete message says "Delete or move those units first", but units can't be moved between properties, so just say "Delete those units first."
Then go ahead with steps 6 and 7: the layout and navigation, then workflow 1. 
- The navigation should make it obvious where to go: Dashboard, Properties, Requests
- The dashboard should show open and urgent request counts plus recent requests, and a friendly empty state if there are none. 
- The properties page lets me add, edit, and delete properties, with the API's error message shown on screen if a delete is blocked. 
- The property detail page shows its units and each unit's requests, and lets me add, edit, and delete units and create a new request for a unit. 
- After any create, update, or delete, show a clear success message, and show errors from the API next to the form or field they belong to. 
- Buttons and form fields should have proper labels so they're accessible. 
- Keep the design clean and simple, appropriate for a landlord managing a few properties. 

When its done, walk through workflow 1 in the browser: create a request for a unit and confirm it shows on both the dashboard and the propertyy page. Commit and push
```

**What Viber did:** Fixed both blocked-delete messages. Built the layout and navigation, dashboard, properties list, property detail page with unit management and per-unit new request, and a minimal requests list. It tested workflow 1 through the same API calls the pages make and said it could not see the UI itself.

**What worked**

- I ran some of the curl tests myself and reported that they matched, then fixed the wording problem before moving on.
- Described the UI by what a landlord needs to see and do, not by components.
- Asked for labels, field-level error messages, success messages and empty states, which are part of the UX criteria.

**What I would change**

- Viber could only test the API calls behind the pages, so the visual check was mine. I should plan my own click-through as a required step.
- "Clean and simple" was too vague, and my later design prompts had to correct for it.

---

## Prompt 7: Steps 8 and 9: request detail page and filters (workflow 2)

**Prompt**

```text
I clicked throught the whole app myself and everything works as exepcted. Keeping property edit on the detail page is fine. Now lets move on to step 8 and 9. 

Step 8, the request detail page, is my main demo workflow, so make it clear and easy to follow. 
- Clicking any request (on the dashboard, property page, or requests page) opens its detail page. 
- The page shows which property and unit the request belongs to, its full details, and when it was created and completed. 
_ I can edit everything, set a vendor, move it Open -> Scheduled -> Completed, enter a cost, reopen it, and delete it. 
- If I try to compplete it without a vendor or enter a negative cost, the error shows next to the right field and nothing is saved. 
- After a successful save, show a clear success message. 

Step 9, the requests page: add filter for status, categroy, priority, and property, plus a helpful empty state when no requests match the filters. 

Test workflow 2 end to end (schedule with a vendor, complete with a cost, confirm the property page shows the updated status and spend), then put the database back to clean seed data, commit, and push.
```

**What Viber did:** Built the request detail page with breadcrumb, summary strip, edit form and delete, linked from every request list, and added Property, Status, Category and Priority filters with two kinds of empty state. Its workflow 2 test showed that completing without a vendor and a negative cost both return 400 and save nothing. An unexpected filter result turned out to be a record I created while clicking around, and Viber confirmed that before removing it.

**What worked**

- Reported that I clicked through the whole app myself before asking for the next steps.
- Wrote workflow 2 as a sequence of actions, including the errors I expect and where they should appear.
- Asked for an end-to-end test and a reset to clean seed data.

**What I would change**

- I did not say what should happen after a successful save. I found that in my own testing (next prompt).
- I did not ask for any styling, which was deliberate, but it left the app plain.

---

## Prompt 8: UX fixes, new cost rule, and first dashboard redesign

**Prompt **

```text
Steps 8 & 9 work fine, and I walked through workflow 2 myself. Two UX issues I noticed on the request detail page:
1. After clicking "Save changes," I stay on the same page and have to navigate away myself. After a successful save, take me back to the page I came from (dashboard, property page, or requests list) and show the success message there. Also add a clear "Back" link at the top of the detail page. 
2. The cost field's placeholder "150.00" looks like a real saved value even though the cost is empty. Use something clearly like an example, such as "e.g. 120.00", or remove it. 

Then lets do a design pass across the whole app. Everything works, but it feels plain and generic and doesn't look like a product a landlord would pay for Don't change any functionality or API behavior. 
- Dashboard: lead with a "Needs attention" section showing urgent and open requests first. Show requests grouped by status (Open, Scheduled, Completed) so workflow is visible at a glance, and show repair spend broken down by property. 
- Requests: make them scannable like a work queue. Use a compact table or dense rows instead of large cards, with a colored priority marker so urgent items stand out immediatelty. 
- Properties: give each property card more visual identity, like an icon or colored header, with its key numbers easy to read. 
- Overall: a more professional SaaS feel, with a clear visual hierarchy, consistent spacing, a "New request" button that's always easy to reach, and color used for meaning (urgent, done) rather than decoration. 
- It should still work on a phone, and all the accessibility work (labels, error messages, focus states) need to stay. 

Also, a rule to add: completing a request REQUIRES a cost. it shouldnt be optional. 0 is allowed. 

Fix the two UX issues first, then show me the dashboard redesign before applying the new style to the other pages.
```

**What Viber did:** Added redirect-after-save with a success message and a Back link, changed the cost placeholder to "e.g. 120.00", added the rule that completing a request requires a cost, and redesigned the dashboard (stat cards, Needs attention, status groups, spend by property, dense request rows, a New request button).

**What worked**

- Reported two concrete problems from my own testing: I stayed on the page after saving, and the grey "150.00" placeholder looked like a saved cost.
- Made a deliberate product decision: completing a request needs a cost, with 0 allowed. I asked for it, so it was my choice and not something Viber added.
- Asked to see the dashboard before the new style was applied to other pages.

**What I would change**

- The design brief was adjectives ("professional SaaS feel") with no reference product.
- I asked for urgent and open requests under Needs attention and also for requests grouped by status, which put the same request in two places.
- I bundled two bug fixes, a new rule and a redesign into one prompt, which made it harder to see which change caused which result.

---

## Prompt 9: Dashboard redesign, round 2


**Prompt**

```text
I looked at the dashboard redesign and I still don't like it. Specific problems: 
1. The same request shows up twice, once in "Needs attention" and again in "By status". Pick one place for each request. 
2. Each row has a dot, a colored bar, and two pills saying all similar things. Use one clear signal for priority, like a small colored tag or entire pill colored, and drop the rest. 
3. The Urgent count says 0 even though there;s an urgent water heater that's scheduled. urgent should mean urgent and not yet completed, and the number should match what's listed. 
4. Its still a long vertical list, and I can't see the workfloe at a glance. 

Please redo the dashboard like this:
- A short row of stats at the top (open, scheduled, urgent not done, total spend)
- A "Needs attention" strip showing only urgent or unscheduled-open items, with the list in the board below not repeating them. 
- A three-column board for Opened, Scheduled, and Completed, with compact cards showing title, property and unit, a priority tag, and cost or vendor where relevant. Columns stack on a phone. 
-  A more confident look overall, with a stronger header, one accent color, and color used only for urgency and status. 

keep all functionality and accessibility as is. Show me the dashboard only, and I'l approve it before you apply the style to the other pages. 

Additionally, 
- "Needs attention" should be urgent requests that aren't completed, plus open requests that haven't been scheduled. A request should appear there or in the board, not both. Make the Urgent stat count the same set tat's listed.

Also reset the database to clean seed data when youre done so AC blowing warm air is back to open
```

**What Viber did:** Replaced the request rows with a single priority tag, changed the Urgent stat to count urgent requests that are not completed, and rebuilt the dashboard as stats, a Needs attention strip and a three-column board. It rebuilt and reseeded the container but did not run `git commit` in this turn, although its closing message said it had committed. Viber also pointed out that my dedupe rule would leave the Open column almost always empty and asked whether I wanted that.

**What worked**

- Listed four specific problems I saw on screen: duplicate request, too many color signals, an Urgent count of 0 beside an urgent scheduled request, and a long vertical list.
- Defined the Urgent stat as the same set that is listed, so the number can be checked against the page.
- Asked to see the dashboard alone before the style was applied to the other pages.
- Asked for a reset so AC blowing warm air is back to Open for the demo.

**What I would change**

- My Needs attention rule contradicted itself. "Unscheduled open" is every open request, and I also said a request should appear there or on the board, not both, so the Open column emptied out. Viber noticed this, not me. I should have decided which requests appear where before asking for a layout.
- The closing message named a commit that this turn never made. I should have checked `git log` right away instead of relying on the report.

---

## Prompt 10: Step 10: verification, testing document, README and diagrams

**Prompt**

```text
okay now step 10. the final verification and documentation. 
1. Fresh-start test: run docker compose down -v, then docker compose up --build. Confirm the app loads at localhost:3001 with seed data. Then run the persistence test again through the API: create a record, docker compose down without -v, up, and confirm its still there. 
2. Full curl test run: re-run every endpoint and rule, including the new "completing needs a cost (0 allowed)" rule, and save the results table to docs/TESTING.md. Reset to clean seed data afterward. 
3. README: app name and description, intended users, tech stack, environment variables with safe example values, how to start with Docker Compose, how to run migrations and seeds, access URLs, how to reproduce both workflows step by step, and the validation rules, includong the cost rule. 
4. Diagrams: a system architecture diagram and an entity relationship diagram as Mermaid in the README. Build them from the actual code and scheme, not from the plan, and telll me how each one maps to the files. 
5. Check there are no secrets in the repo, .env is ignored, and the LICENSE is there. 

commit and push, then give me the full commit SHA.
```

**What Viber did:** Ran the fresh-start and persistence tests, a 32-case curl matrix saved to `docs/TESTING.md`, wrote the README with a Mermaid ER diagram and architecture diagram, and audited for secrets. The first matrix run had 3 failures, all in its own harness (a leftover test property and a wrong expected count). It fixed them and reran to 32 of 32. It also noticed two commits it had not made and kept the newer design files instead of overwriting them.

**What worked**

- Split the work into five checks I could verify one by one.
- Asked for the persistence test again through the API, and for the new cost rule to be included in the curl run.
- Required diagrams built from the actual code and schema, not the plan, and asked Viber to tell me how each maps to the files.
- Asked for a secrets audit and for the full commit SHA.

**What I would change**

- I asked for the README and diagrams before the UI was final, so the README went stale (next prompt).
- I should have told Viber to compare the README with the UI again after any later UI change.

---

## Prompt 11: README correction

**Prompt**

```text
README Workflow 1, step 3 is out of date. Needs attention now only shows urgent requests that aren't completed. Update it to say a new request appears in the Open column of the dashboard board (and also in Needs attention if its priority is Urgent), on the Requests page, and under its unit on the property page. Check the rest of the README against the current UI for similar stale wording, then commit and push and give me the new full SHA
```

**What Viber did:** Updated Workflow 1 step 3 and the Workflow 2 wording to match the current dashboard, then checked the rest of the README against the code. Those two spots were the only stale lines.

**What worked**

- Found the stale sentence myself by comparing the README with the app after the redesign.
- Gave Viber the exact replacement behavior and asked it to check the rest of the README for similar problems.
- Asked for the new full SHA so my submission points at the corrected version.

**What I would change**

- I should re-read the README against the app after every UI change, not only at the end.
- Any commit after this one (including adding this log) changes the SHA I submit, so the log is added last.

---

## Review and testing I did myself

- Ran the `psql` checks to confirm the tables and seed data after the schema step, and ran some of the curl tests myself after the API step.
- Clicked through the whole app in the browser after the UI steps and again after the request detail page. That is how I found the redirect-after-save problem and the misleading cost placeholder.
- Looked at the app on screen after each design round. I judged the plain first version too generic, then rejected the first redesign with four specific problems.
- Cloned the repository from GitHub into a separate folder and followed only the README's Docker instructions at commit `9ee2672`. The containers came up healthy and the dashboard showed 2 open, 1 scheduled, 1 urgent not done and 3 completed.
- Opened the README on GitHub to confirm both Mermaid diagrams render.

## Overall reflection

**What worked best:** asking for a plan before any code, writing rules as behavior I could test, asking for results to be shown, and checking Viber's reports myself instead of trusting them. Several of Viber's best moments came from that: it diagnosed the missing `standalone` output, it said when a failing test was its own mistake, and it flagged that my dashboard rule would empty a column.

**What I would change next time:** put ports, repo setup and commit habits in the first prompt, settle exactly which records appear where before asking for a layout, keep each prompt to one kind of change, check `git log` after every step, and re-read the README against the app after every UI change.

**Not built (ideas for later):** a Vendor model, login and a tenant portal, photo uploads, notifications, and an annual expense export.
