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
