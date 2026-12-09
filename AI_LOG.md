# AI Usage Log — CIS 285 Final Project

Student: Zhalgas Tileumuratin · Branch: `feature/zhalgast-final` · Feature: F3 — Monthly Budget

---

## Entry 1 — Step 2 (Part A + Part B): existing-system analysis and feature plan

- **Date:** 2026-12-09 (UTC)
- **Tool:** Claude Code (VS Code extension), model Claude Opus 5.5
- **Purpose:** Inspect the existing Spliit codebase; produce the architecture, data-model and sequence diagrams and the feature plan for F3 Monthly Budget. No implementation.

### Prompt (verbatim)

<details>
<summary>Full prompt given to the AI</summary>

```text
You are working in a GitHub Codespace on my copy of Spliit for the CIS 285 Final Project at the University of Michigan-Dearborn.

The application uses Next.js, React, TypeScript, Tailwind, tRPC, Prisma, and PostgreSQL.

Student: Zhalgas Tileumuratin
Feature branch: feature/zhalgast-final
Selected feature: F3 — Monthly Budget.

Your task is to complete Step 2 (Part A and Part B) of the assignment: understand the existing system and prepare the feature plan.

**IMPORTANT CONSTRAINTS**

- Verify that the current branch is feature/zhalgast-final before proceeding. If it is not, report this and stop.
- Do not implement the feature yet.
- Do not modify application source code, package.json, database schemas, or configuration files.
- Do not modify .devcontainer/ or existing Prisma migrations.
- Do not create branches, commit, or push.
- Inspect the actual repository before writing documentation. Do not invent file paths, models, relationships, or API procedures.
- Only create or update the documentation files specified below.

**BASELINE VERIFICATION**

The following checks have already been performed manually:
- Application starts successfully in GitHub Codespaces.
- A test group with three participants was created.
- A $60 expense was successfully created and split equally.
- npm test: 42 test suites passed, 510 tests passed, execution time 6.846 seconds.
- npm run check-types: completed without errors.

## PART A — Existing system architecture and data model

Inspect the repository structure, src/app/, src/components/, src/trpc/routers/, src/lib/, prisma/schema.prisma, and relevant configuration.

1. Create design/final/architecture.puml.

Create a valid PlantUML component diagram of the EXISTING system showing:

- Browser
- Next.js pages and React components
- tRPC API layer
- Shared business logic and validation
- Prisma ORM
- PostgreSQL database
- Directional, labeled dependencies showing which layers call which

Use actual repository paths and components where appropriate.

2. Create design/final/data-model.puml.

Create a valid PlantUML class diagram based on the EXISTING prisma/schema.prisma.

Include every model, its main fields and types, primary and foreign keys, relationships, and multiplicities.

The assignment specifically identifies:

- Group
- Participant
- Expense
- ExpensePaidFor
- Category
- ExpenseDocument
- RecurringExpenseLink
- Activity

Include all actual schema enums, including SplitMode, RecurrenceRule, and ActivityType.

Verify every relationship and multiplicity against the schema. Include additional models or enums if they exist in the actual repository.

Do not include our proposed monthly budget field in this diagram because it represents the existing system.

3. Trace an existing "add an expense" request from the React form through tRPC, input validation, business logic, Prisma, and PostgreSQL.

Identify the actual files and relevant functions involved.

## PART B — Feature planning

Feature F3: Monthly Budget.

Assignment minimum behavior:
Set one monthly budget amount for a group. The Stats page shows this month's spending against the budget, highlighted when it is over.

Proposed design:

- Store one optional monthly budget amount per group.
- Follow the application's existing monetary representation and currency conventions.
- Allow users to set and update the budget through the existing group Settings page, or another existing interface if the repository architecture makes that more appropriate.
- Validate the budget on the server using the project's existing Zod validation patterns.
- Display the configured budget, current calendar month's spending, remaining amount or over-budget amount, and a visual progress indicator on the Stats page.
- Clearly highlight spending that exceeds the budget.
- Handle groups that have not configured a budget.
- Ensure existing groups and expenses remain unaffected.
- Exclude reimbursements or settlement transactions from spending where appropriate, following existing application semantics.
- Define consistent calendar-month boundaries and reuse existing date-handling conventions.
- Inspect existing monthly-spending logic and tests before proposing new logic. Reuse existing functionality where appropriate.
- Do not add unnecessary dependencies or unrelated features.

Create docs/final/feature-plan.md, approximately 2–3 pages, using the professor's required structure:

# Feature plan: Monthly Budget

## 1. Existing system (Part A)
- Architecture diagram path and one explanatory paragraph.
- Data model diagram path and one explanatory paragraph.
- Existing add-an-expense request trace with actual file paths.

## 2. Existing code I will change
- List actual affected files.
- Explain each file's purpose in one sentence.
- Distinguish existing files from proposed new files.

## 3. Requirements
- Define 3–5 functional requirements, labeled FR-01 through FR-05.
- Give each functional requirement a testable Given/When/Then acceptance criterion.
- Define one nonfunctional requirement, NFR-01.
- Include a clear out-of-scope section.

## 4. Design
- Database: proposed field, type, nullability, monetary units, and migration name.
- API: proposed new or modified tRPC procedures and server-side input validation.
- UI: affected pages, layout, and behavior. Include a simple text wireframe.
- Business logic: calculation of current-month spending, remaining budget, usage percentage, and over-budget status.
- Explain month boundaries and expense exclusions.
- Sequence diagram reference: design/final/sequence.puml.

Create design/final/sequence.puml.

The sequence diagram should illustrate the planned monthly budget update and retrieval/display flow, including the UI, tRPC, validation, Prisma, and database.

Include an invalid-input rejection path and identify any proposed procedure names as proposed rather than existing.

## AI USAGE DOCUMENTATION

Create or append to AI_LOG.md.

Record this prompt, the purpose of AI usage, the repository inspection performed, generated deliverables, baseline verification results, and decisions that require human review.

Do not fabricate test results, diagram rendering results, or actions that were not performed.

## FINAL REPORT

After completing the documentation, report:

1. Files inspected.
2. Files created or updated.
3. Existing architecture summary.
4. Proposed monthly budget implementation approach.
5. Existing logic that can be reused.
6. Functional requirements summary.
7. Assumptions, risks, and decisions requiring review.
8. Git status confirming that only documentation files changed.

Stop after completing the planning documents. Do not implement, commit, or push anything.
```

</details>

### Repository inspection performed by the AI

- `git branch --show-current` returned `feature/zhalgast-final`, and the working tree was clean before any work started.
- Read `prisma/schema.prisma` in full. Listed `prisma/migrations/` (29 entries). Read the `20240108194443_add_categories` migration to confirm that `Expense.categoryId` has a `NOT NULL` foreign key and that Category 0 is seeded, and read `20261010120000_add_group_deletion` as an example migration.
- Listed every file under `src/app/` and `src/trpc/`. Read `src/trpc/init.ts`, `src/trpc/client.tsx`, `src/trpc/routers/_app.ts`, `routers/groups/index.ts`, `get`, `getDetails`, `create` and `update.procedure.ts`, `routers/groups/expenses/index.ts` and `create.procedure.ts`, and `routers/groups/stats/index.ts` and `overview.procedure.ts`.
- Read `src/lib/schemas.ts`, `src/lib/monthly-spending.ts` and part of `monthly-spending.test.ts`, `src/lib/totals.ts`, `src/lib/prisma.ts`, the money helpers in `src/lib/utils.ts`, and parts of `src/lib/api.ts` (`createGroup`, `createExpense`, `updateGroup`, `getGroup`, `getGroupExpenses`) and `src/lib/api.test.ts`.
- Read `src/app/api/trpc/[trpc]/route.ts`, `expenses/create-expense-form.tsx`, the `submit()` handler in `expenses/expense-form.tsx`, `edit/page.tsx` and `edit/edit-group.tsx`, `stats/page.tsx`, `page.client.tsx`, `stats-range.ts`, `stat-bar.tsx` and `totals.tsx`, `current-group-context.tsx`, `group-tabs.tsx`, and the submit section of `src/components/group-form.tsx`.
- Checked the i18n fallback in `src/i18n/request.ts` (other locales are merged over `en-US` with `deepmerge`), confirmed that the JSON export selects group fields explicitly, listed `e2e/`, and searched for existing budget code (none found).

### Deliverables generated

| File | Status |
|---|---|
| `design/final/architecture.puml` | Created |
| `design/final/data-model.puml` | Created |
| `design/final/sequence.puml` | Created |
| `docs/final/feature-plan.md` | Created |
| `AI_LOG.md` | Created (this file) |

No application source code, `package.json`, Prisma schema, migrations, configuration or `.devcontainer/` files were changed. Nothing was committed or pushed.

### Baseline verification

The following checks were **performed manually by the student before this session**, as reported in the prompt. The AI did not re-run them:
- The app starts in GitHub Codespaces. A test group with 3 participants was created, and a $60 expense was split equally.
- `npm test`: 42 suites passed and 510 tests passed (6.846 s).
- `npm run check-types`: no errors.

**Diagram rendering:** not performed. Neither `plantuml` nor `java` is installed in the Codespace. The AI only checked that each `.puml` file has one `@startuml` and one `@enduml`. **The student must render all three diagrams** (for example with the VS Code PlantUML extension or plantuml.com) and fix any syntax errors.

### Decisions requiring human review

1. Use a separate proposed procedure, `groups.updateMonthlyBudget`, instead of adding the field to `groupFormSchema` and `groups.update`.
2. Return the budget status inside the existing `groups.stats.overview` query, computed from all expenses so that it ignores the range selector.
3. Reject a budget of `0`; `NULL` means "no budget". The upper limit is the same as the expense limit (`10_000_000_00` minor units).
4. Let the client decide which month is "this month" from its local timezone (the same as `stats-range.ts`) and send it as `currentMonth`, with a UTC fallback on the server. Expenses are assigned to months by their UTC date-only `YYYY-MM`.
5. Exclude reimbursements. Negative-amount expenses reduce spending, consistent with `getTotalGroupSpending`.
6. Do not convert the stored budget when the group currency changes.
7. Check the multiplicities in `data-model.puml`, especially Category "1" (the Prisma type is `Category?` but the database column is `NOT NULL`) and the references without a foreign key, drawn as dashed arrows.

---

## Entry 2 — Planning revisions after independent ChatGPT review

- **Date:** 2026-12-09 (UTC)
- **Tool:** Claude Code (VS Code extension), model Claude Opus 5.5
- **Purpose:** Apply minor planning improvements recommended by an independent review. No implementation.

### Independent review (as reported by the student)

The student had ChatGPT review the Entry 1 feature plan and the sequence diagram that was visible to it against the CIS 285 Final Project rubric. Per the student, the review **approved the overall design in principle, subject to diagram rendering and source-code verification**. Claude Code did not see the review transcript; this entry records the student's summary of it.

**Limitations of that review (to keep in mind):**
- It was based on the documents and the diagram it was shown. It did not inspect the repository, run the code or tests, or render all of the PlantUML diagrams.
- Its approval therefore does not verify the file paths, function names or schema facts in the plan. Those were checked against the source by Claude Code in Entry 1, and the student should still check them.
- All three `.puml` files are still unrendered (no PlantUML or Java in the Codespace).

### Recommendations received (verbatim summary of the prompt)

1. Add an idempotent `seed:demo` script and its `package.json` registration to the planned changes. It must create group `final-demo` with 3 participants, a monthly budget and several current-month expenses, and must not duplicate data on repeated runs.
2. State that the progress-bar width is clamped to 0–100% while the spending and usage calculations stay accurate, including negative net spending from refunds.
3. Add test cases for: spending below the budget; spending equal to the budget; spending above the budget; negative net spending; no budget; previous-month expenses and reimbursements excluded; invalid budget values rejected; and the Stats date-range selector not affecting the current-month summary.
4. Record the review, its limitations, the recommendations and the resulting changes in this log.

Constraints restated: do not implement; do not modify source code, `package.json`, the Prisma schema, existing migrations or `.devcontainer/`; do not commit or push.

### Additional repository inspection

- Read the `scripts` block of `package.json`. The existing `"generate-currency-data": "tsx ./src/scripts/generateCurrencyData.ts"` is the pattern for the new script. `tsx` and `dotenv` are already installed.
- Listed `scripts/` and `src/scripts/`, and read the start of `src/scripts/migrate.ts` and `prisma.config.ts`. The latter loads `.env` via `dotenv` because Prisma 7 no longer does.
- Confirmed the `@/*` → `./src/*` path alias in `tsconfig.json`.
- Looked up the seeded category IDs in `prisma/migrations/20240108194443_add_categories/migration.sql`: 1 Payment, 8 Dining Out, 9 Groceries, 18 Rent, 31 Gas/Fuel, 36 Utilities.

### Resulting changes

**`docs/final/feature-plan.md`:**
- §2: added `package.json` (the `seed:demo` registration) to the existing files to change. Added `src/scripts/seedDemo.ts`, `updateMonthlyBudget.procedure.test.ts` and `overview.procedure.test.ts` to the proposed new files.
- §4 Business logic: `percentUsed` is explicitly unclamped and the bar width is `clamp(percentUsed, 0, 100)`. Equal-to-budget is defined as *not* over budget. Added a worked negative-spending example.
- §4 UI: the bar uses the clamped width; the text uses the unclamped values.
- New §4 subsection "Demo data": the data set, fixed IDs, dates computed at run time, a single-transaction upsert/delete/recreate for idempotency, and a known limitation.
- New §4 subsection "Test plan": T1–T9 covering every recommended case, plus a manual seed idempotency check.
- New decision 7: the seed resets manual edits and uses the current UTC month.

**`design/final/sequence.puml`:**
- Logic step notes that net spending can be negative, `percentUsed` is unclamped and equal-to-budget is not over budget.
- Added the bar-clamp step on the Stats page and folded the equal and negative cases into the "not over budget" branch.
- Added a note that the range selector does not affect the budget summary (T8).
- Added section C, the proposed `seed:demo` flow, and updated the title.

No application source code, `package.json`, Prisma schema, migrations, configuration or `.devcontainer/` files were changed. Nothing was committed or pushed. No tests or renders were run in this session.

### Decisions requiring human review (new)

1. The demo seed deliberately exceeds the budget ($560 against $500) to show the highlight. The under-budget state is shown live by raising the budget in Settings.
2. For idempotency the seed deletes and recreates the demo group's expenses instead of upserting each one. This resets edits made to the demo group.
3. The procedure-level tests use `appRouter.createCaller` with a mocked `@/lib/api`. The repo has no existing procedure-level tests, so this is a new test pattern.

---

## Entry 3 — PlantUML rendering verification

- **Date:** 2026-12-09 (UTC)
- **Performed by:** the student (manual). Claude Code only recorded the result and did not render anything itself.

### What was done (as reported by the student)

- **Tooling:** the student installed Java and Graphviz directly in the GitHub Codespace (no `.devcontainer/` change was reported).
- **Previews:** all three diagrams previewed successfully in VS Code:
  - `design/final/architecture.puml`
  - `design/final/data-model.puml`
  - `design/final/sequence.puml`
- **Independent check:** ChatGPT reviewed the rendered previews and confirmed that they rendered successfully.
- **Limitation:** ChatGPT said the image resolution limited detailed verification. Its review confirms that the diagrams render, but not that every label, multiplicity and arrow is correct. The student should still check the content against `prisma/schema.prisma` and the source files at full resolution.

This resolves the open item from Entries 1–2 ("diagrams not rendered").

### Observation recorded by Claude Code (not fixed)

When this entry was written, the last line of `design/final/architecture.puml` read `@endumlplant` instead of `@enduml`. The file was modified at 17:47 UTC, after Claude Code's last edit and possibly after the preview. The student asked that no other files be modified, so Claude Code did not fix it. **Action for the student:** change the line back to `@enduml` and re-preview the diagram before submission. `data-model.puml` and `sequence.puml` end correctly.

No application source code, `package.json`, Prisma schema, migrations, configuration, `.devcontainer/` or diagram files were changed in this entry. Nothing was committed or pushed.

---

## Entry 4 — Step 3: implementation of F3 Monthly Budget

- **Date:** 2026-12-09 (UTC)
- **Tool:** Claude Code (VS Code extension), model Claude Opus 5.5
- **Purpose:** Implement the approved plan (database, API, business logic, UI, tests and demo seed), verify it, and document the results.

### Key instructions from the prompt
- **Before starting:** verify the branch and the planning commit, and read the plan, the sequence diagram and this log first.
- **Guardrails:** no new branches, commits or pushes. Never touch `.devcontainer/` or existing migrations. Keep the LICENSE. No unnecessary dependencies.
- **Database and API:**
  - Add `Group.monthlyBudget Int?` (minor units) with `npx prisma migrate dev --name add_group_monthly_budget`. Stop if Prisma asks for a reset.
  - Add `groups.updateMonthlyBudget`: set, update or clear; server-side Zod; reject zero, negative, fractional, string and over-limit values.
  - Extend `groups.stats.overview`, and implement `getMonthlyBudgetStatus()` in `src/lib/monthly-budget.ts`. Current month only; reimbursements excluded; negative amounts reduce spending. Independent of range and participant. Client-local month with UTC fallback. Spending equal to the budget is not over.
- **UI:** a Settings card and a Stats card. Show budget, spent, remaining or over, and %. Bar clamped to 0–100% but numbers unclamped. Destructive styling plus a text warning. A "no budget" message with a link to Settings. Strings in `messages/en-US.json`.
- **Tests:** at least 3 new Jest tests covering the approved test plan (T1–T8 and timezone behavior), without weakening existing tests.
- **Seed:** `src/scripts/seedDemo.ts` and the `seed:demo` script, idempotent, group `final-demo`, results $500 / $560 / 112% / $60 over. Also check (read-only) whether the Codespace runs it automatically.
- **Verification and docs:** run `npm test`, `npm run check-types` and `npm run seed:demo`. Document the results in `feature-plan.md` and here. Do not claim human verification that has not happened.

### Pre-checks
- Branch `feature/zhalgast-final`; the working tree was clean. `HEAD` was `46f8b9a docs: analyze existing architecture and plan monthly budget feature`, which contains all five planning files. The `@endumlplant` typo noted in Entry 3 had been fixed by the student before that commit.
- `npx prisma migrate status` reported the database up to date (28 migrations) with no drift.
- `.devcontainer/` was read only, never modified. `post-create.sh` step 5 runs `npm run seed:demo` automatically when the script exists, after `npm ci`, whose `postinstall` runs `prisma migrate deploy && prisma generate`. Because the script runs with `set -euo pipefail`, a failing seed would fail Codespace setup.

### Implementation approach
- **Database:** added `monthlyBudget Int?`. `prisma migrate dev` generated and applied `20261209175910_add_group_monthly_budget` (`ALTER TABLE "Group" ADD COLUMN "monthlyBudget" INTEGER;`). No reset was requested or performed.
- **Logic:** a pure, dependency-free `src/lib/monthly-budget.ts`. It uses the same UTC `YYYY-MM` rule for expense months and the same reimbursement exclusion as the existing `getSpendingOverTime`/`getExpensesByMonth`. `percentUsed` is unclamped; `getBudgetBarWidth` clamps only the bar.
- **API:** `monthlyBudgetSchema` (`int`, `positive`, `max(10_000_000_00)`, `nullable`, reusing the existing `amountTenMillion` message), `updateGroupMonthlyBudget()` modeled on `updateGroup()` (existence check plus an `UPDATE_GROUP` activity), and the new procedure. `stats.overview` takes an optional `currentMonth` (regex-validated) and computes the budget from the **unfiltered** expenses it already loads, so it adds no query.
- **UI:** the Settings card uses react-hook-form, `zodResolver`, `amountAsMinorUnits` and the server schema on the converted value, with toasts and `utils.groups.invalidate()`. The Stats card reuses `StatBar`, `formatCurrency`, shadcn `Card`/`Button` and `next-intl`, and shows the month name.
- **Seed:** fixed IDs and one interactive transaction: upsert the group, delete the group's expenses, remove extra participants, upsert the 3 participants, then create the 6 expenses. Dates are relative to the current UTC month.

### Files
- **Created:**
  - `prisma/migrations/20261209175910_add_group_monthly_budget/migration.sql`
  - `src/lib/monthly-budget.ts` and `src/lib/monthly-budget.test.ts`
  - `src/trpc/routers/groups/updateMonthlyBudget.procedure.ts` and `.test.ts`
  - `src/trpc/routers/groups/stats/overview.procedure.test.ts`
  - `src/app/groups/[groupId]/edit/monthly-budget-form.tsx`
  - `src/app/groups/[groupId]/stats/monthly-budget.tsx`
  - `src/scripts/seedDemo.ts`
- **Modified:**
  - `prisma/schema.prisma`, `package.json` (one script line) and `messages/en-US.json`
  - `src/lib/schemas.ts`, `src/lib/schemas.test.ts` (tests added only) and `src/lib/api.ts`
  - `src/trpc/routers/groups/index.ts` and `src/trpc/routers/groups/stats/overview.procedure.ts`
  - `src/app/groups/[groupId]/edit/edit-group.tsx` and `src/app/groups/[groupId]/stats/page.client.tsx`
  - `docs/final/feature-plan.md` (§5–6 appended) and `AI_LOG.md`
- **Not modified:** existing migrations (and `migration_lock.toml`, see Problems), `.devcontainer/`, `LICENSE`, Jest/Next/TS configuration. No dependency was added.

### Tests executed (actual results)
- `npm test`: **48 suites, 610 tests passed** (baseline 42 / 510), 0 failed, 0 skipped, 5.4 s. Each file runs in two timezone projects; the additions are 3 new test files and 50 new tests per project.
- `npm run check-types`: **0 errors**.
- `npm run check-formatting`: all files pass. `npm run lint`: warnings only, all in pre-existing files; none in changed files.
- **Mutation sanity checks:** with `.positive()` changed to `.nonnegative()`, the "rejects zero" tests failed. With the budget computed from range-filtered expenses, T8 failed. Both changes were reverted and the code restored, which was confirmed by the later full run.
- `npm run seed:demo` **twice**: both exit 0 with "1 group, 3 participants, 6 expenses". A direct SQL check with `pg` confirmed group `final-demo` (USD, `monthlyBudget 50000`), participants `final-demo-alice`/`-bob`/`-charlie`, expenses `final-demo-exp-1` to `-6` with the expected dates, amounts and flags, and 16 `ExpensePaidFor` rows. The student's existing group still has 1 expense and `monthlyBudget NULL`.
- A temporary script (deleted afterwards) ran the real router with `createCaller` and the real Prisma and PostgreSQL. It returned `budget 50000, spent 56000, remaining -6000, percentUsed 112, isOverBudget true`, identical with no range, a November-only range, participant Bob and the UTC fallback. Invalid updates (`0`, `-100`, `12.5`, `1000000001`, `"500"`) returned `BAD_REQUEST` and left 50000 stored. `null` cleared the budget, 70000 gave 80% and not over, and the budget was then restored to 50000.
- Against the running dev server over HTTP, `/groups/final-demo`, `/stats` and `/edit` returned **200**. A malformed `currentMonth` and the budgets `-100`, `12.5` and `"500"` returned **400**.

### Problems encountered and resolutions
1. `prisma migrate dev` did not regenerate the Prisma 7 client. **Fix:** ran `npx prisma generate`.
2. `prisma migrate dev` rewrote the comment and trailing newline of `migration_lock.toml`. **Fix:** reverted with `git checkout` so no migration file except the new one changed.
3. Prettier re-indented the whole overview procedure because of a long destructuring line. **Fix:** destructured inside the body instead, keeping the diff at 18 added lines.
4. In the procedure tests, `jest.mock('@/lib/prisma')` failed to resolve, then `superjson` and `nanoid` failed as ESM. **Fix:** used relative `jest.mock` paths and local mocks for `superjson` and `../../../lib/random`, the same approach as `api.test.ts`, with no config change.
5. The already-running dev server returned `monthlyBudget: null` because it had loaded the old Prisma client. **Resolution:** not restarted, because the process belongs to the student. The code was verified with a fresh process instead. **Action:** restart `npm run dev`.
6. The Stats card was first placed above `SummaryStats`. **Fix:** moved it between `SummaryStats` and Totals, as planned.
7. The final combined verification command was killed by the OS (exit 137, memory pressure from the running dev server and VS Code) after `npm test` (48 suites, 610 tests passed, 11.2 s) and `npm run check-types` (0 errors) had completed. **Fix:** ran the remaining steps one at a time. `check-formatting` passed, the third `seed:demo` run exited 0 with the same 1/3/6 counts, and `git status` confirmed `.devcontainer/`, `LICENSE` and the existing migrations unchanged.

### Assumptions and remaining limitations
- **Browser checks not done:** the AI did not view the UI in a browser. The visual checks (Settings form behavior and toasts, the Stats card layout, red styling and warning, the no-budget state and the link) are **pending manual verification by the student**. No human verification is claimed here.
- **e2e not run:** the Playwright suite needs Docker. The existing specs were inspected: they use exact `'Save'` button names and named inputs, so the new card should not conflict, but this was not run.
- **Month boundaries:** the seed dates expenses in the current **UTC** month, and the Stats card uses the browser's **local** month. Within a few hours of a month boundary, or if the demo is viewed in a later month, the card can show a different month's spending. Re-run `npm run seed:demo` to refresh.
- **Hydration edge case:** the client month is computed during render, as `stats-range.ts` already does for "This month". If the server and browser timezones straddle a month boundary, React may log a one-time hydration warning for the card title.
- **Activity rows:** the verification script's set, clear and restore calls added 3 `UPDATE_GROUP` activities to the demo group. The seed does not delete activity rows.
- **Settings order:** with `ENABLE_GROUP_DELETION` on, the "Delete group" card appears above the budget card.
- **Earlier decisions:** currency changes do not convert the budget, and there is no authentication. Both are documented decisions from Entry 1 and unchanged.
- **Next steps (student):** review the diff, run the manual checks, then commit. Nothing was committed or pushed by the AI.

---

## Entry 5 — Manual acceptance testing, finalization and diff review

- **Date:** 2026-12-09 (UTC)
- **Tool:** Claude Code (VS Code extension), model Claude Opus 5.5
- **Purpose:** Record the student's browser acceptance testing, update the test results, add the README section, review the full diff, and re-run verification. No application code was changed in this entry.

### Manual browser testing (performed by the student; reported to the AI, not observed by it)
1. The seeded demo group shows a $500 budget, $560 spent, 112% usage and a red $60 over-budget warning.
2. With the budget set to $700: $560 spent, $140 remaining, and an 80% progress bar in normal (non-red) styling.
3. The saved budget persists after a hard browser refresh.
4. A budget of zero is rejected with a validation error, and the stored budget is unchanged.
5. Changing the Stats period selector does not affect the current-month budget summary.
6. Clearing the budget shows the no-budget message.
7. Existing Stats components still render correctly.

Not reported separately: the save toast, and following the "Set a budget in Settings" link. The test table says so explicitly.

### Initial stale-environment issue and resolution
The first browser check showed "no budget configured" for the demo group. Entry 4 had predicted the cause: the `npm run dev` process had started before the migration and still held the old Prisma client, which has no `monthlyBudget` field. **Resolution (by the student):** regenerated the Prisma client, re-ran `npm run seed:demo` and restarted the dev server. After that, all the checks above passed. A fresh Codespace should not hit this, because `post-create.sh` runs `npm ci` (and with it `prisma generate`) before the app starts, but this has **not yet been verified**.

### Changes in this entry
- `docs/final/feature-plan.md` §6:
  - The four "Pending manual verification" rows are now **Pass (student-reported)** and record exactly what was reported.
  - Added student-reported rows for zero rejection, period-selector independence and the existing Stats cards.
  - Added a note separating automated evidence (run by the AI) from student-reported browser evidence, and listing what is still not done (fresh-Codespace verification, Playwright).
- `README.md`: added a "CIS 285 Final Project" section at the top. It covers the student, the feature, demo steps, expected results, commands, actual test results, links to the plan and the three diagrams, a **placeholder for the PR URL**, and credit to Spliit, Sebastien Castiel and contributors, and the MIT License. The original README follows unchanged; a byte-for-byte comparison confirmed it. `LICENSE` is unchanged.

### Verification re-run (separately, to avoid the earlier out-of-memory kill)
- `npm test`: **48 suites, 610 tests passed**, 0 failed (6.2 s).
- `npm run check-types`: **0 errors** (exit 0).
- `git diff HEAD -- prisma/migrations .devcontainer LICENSE` was empty: existing migrations, `migration_lock.toml`, `.devcontainer/` and `LICENSE` are unchanged. The only new migration is `20261209175910_add_group_monthly_budget`.
- The Playwright e2e suite was **not** run.

### Diff review against the plan (AI)
The implementation matches the approved plan:
- Nullable `Int?` column in minor units, through a new migration only.
- A separate `updateMonthlyBudget` procedure with server-side Zod.
- `stats.overview` extended from the already-loaded, unfiltered expenses.
- The UTC expense-month rule with a client-local current month and a UTC fallback.
- Reimbursements excluded and negative amounts counted; equal-to-budget not over; bar clamped but numbers not.
- Both UI cards, English strings, and an idempotent seed limited to `final-demo`.

Documented differences are in feature-plan §5. No blocking defects were found. Minor, non-blocking observations:
1. **Rounding at 100%:** `percentUsed` is rounded, so spending just over the budget (for example $500.01 against $500) shows "100% used" next to the red "Over budget by $0.01". The over/under status itself is exact.
2. **Hydration edge case:** the client month is computed during render, the same pattern as the existing `stats-range.ts`. Near a month boundary, if the server and browser timezones straddle it, React can log a one-time hydration warning for the card title.
3. **Long-open tab:** the current month is fixed when the Stats page mounts. A tab left open across a month change keeps the old month until it is reloaded.
4. **Seed transaction timeout:** the seed uses one interactive transaction with Prisma's default 5-second timeout. It completed quickly in every run here, but a very slow first-time Codespace could in principle exceed it. `post-create.sh` would then report the failure. This was not observed.
5. **Settings order with group deletion on:** the "Delete group" card appears above the budget card. Group deletion is off by default.
6. **Earlier decisions (Entry 1), unchanged:** budgets are not converted when the currency changes, and there is no authentication.

### Remaining submission tasks (student)
- Review and commit the Step 3 changes on `feature/zhalgast-final`, push, and open the pull request to `main`.
- Replace the PR URL placeholder in `README.md` and commit that change.
- Merge into `main` as the course requires, then create a **fresh Codespace on `main`** and confirm setup completes. Check that `seed:demo` runs automatically and that `/groups/final-demo/stats` shows $500 / $560 / 112% / $60 over. This has not been done yet.
- Optionally run the Playwright e2e suite (`npm run e2e`, needs Docker). It has not been run.

---

## Entry 6 — Fresh-Codespace verification on `main` and repository rename

- **Date:** 2026-12-09 (UTC)
- **Tool:** Claude Code (VS Code extension), model Claude Opus 5.5
- **Purpose:** Record the student's verification of the merged project in a new Codespace, and update the pull request URL after the repository rename. Documentation only; no application code, migrations or configuration were changed, and nothing was committed or pushed by the AI.

### Context (as reported by the student)
- Pull request #1 (`feature/zhalgast-final` → `main`) was merged.
- The repository was renamed to `cis285-final-zhalgast`. The new PR URL is https://github.com/zhako2118/cis285-final-zhalgast/pull/1.

### Fresh Codespace verification (performed by the student; reported to the AI, not observed by it)
In a completely new Codespace created from `main`:
1. Automatic environment setup completed successfully.
2. The application started on port 3000.
3. The demo group was seeded automatically.
4. The Monthly Budget feature showed the expected results: $500 budget, $560 spent, 112% usage and $60 over budget.
5. `npm test` and `npm run check-types` completed successfully. Exact suite and test counts from this run were not reported.

This closes the open item from Entry 5: a fresh Codespace does not hit the stale-Prisma-client issue, and `seed:demo` runs automatically during setup.

### Changes in this entry
- `README.md`: pull request link updated from the old repository name (`cis285-final--zhalgast-`) to `https://github.com/zhako2118/cis285-final-zhalgast/pull/1`.
- `docs/final/feature-plan.md` §6: the "Evidence sources" note no longer lists the fresh-Codespace check as pending, and a new "Fresh Codespace on `main` (student-reported)" table records the six checks above.
- `AI_LOG.md`: this entry. Earlier entries were left as written; the Entry 5 "Remaining submission tasks" list reflects the state at that time.

### Still not done
- The Playwright e2e suite (`npm run e2e`) has not been run.
- The changes in this entry (README.md, docs/final/feature-plan.md, AI_LOG.md) are uncommitted; the student must commit them.
