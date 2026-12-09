# Feature plan: Monthly Budget

**Student:** Zhalgas Tileumuratin · **Branch:** `feature/zhalgast-final` · **Feature:** F3 — Monthly Budget
**Status:** Planning only. No application code has been changed.

## 1. Existing system (Part A)

**Architecture diagram:** [`design/final/architecture.puml`](../../design/final/architecture.puml)

Spliit is a Next.js App Router application. Pages under `src/app/groups/[groupId]/` (Expenses, Balances, Information, Stats, Activity, Settings/`edit`) are thin server components that render client components. Those client components use shared UI from `src/components/` (shadcn primitives in `ui/`, `group-form.tsx`, `money.tsx`) and call the server only through the typed tRPC React client (`src/trpc/client.tsx`). Requests go to one route handler, `src/app/api/trpc/[trpc]/route.ts`, which sends them to `appRouter` (`src/trpc/routers/_app.ts`). That router contains `groups` (with `expenses`, `balances`, `stats` and `activities` sub-routers) and `categories`. Each procedure is built from `baseProcedure` (`src/trpc/init.ts`, superjson transformer, empty context and no authentication). It validates its input with Zod schemas from `src/lib/schemas.ts`. It then calls data-access functions in `src/lib/api.ts` or pure calculation modules in `src/lib/` (`totals.ts`, `monthly-spending.ts`, `balances.ts`, `shares.ts`). Data access uses the Prisma client singleton in `src/lib/prisma.ts` (Prisma 7 with the `PrismaPg` driver adapter, client generated into `src/generated/prisma/`). Prisma talks to PostgreSQL, and the schema is versioned in `prisma/migrations/`.

**Data model diagram:** [`design/final/data-model.puml`](../../design/final/data-model.puml)

`Group` is the aggregate root. It owns `Participant`, `Expense` and `Activity` rows, and deleting a group cascades to all three. Each `Expense` has exactly one payer (`paidById` → `Participant`) and one `Category` (`categoryId` is `NOT NULL DEFAULT 0` with a foreign key, even though Prisma types the relation as `Category?`). It is split across participants through the join table `ExpensePaidFor`, which has the composite key `(expenseId, participantId)` and a `shares` value. An expense can have many `ExpenseDocument` receipts (nullable foreign key, no cascade) and at most one `RecurringExpenseLink` (`currentFrameExpenseId @unique`). Some columns refer to other rows only by convention: `RecurringExpenseLink.groupId`, `Activity.participantId` and `Activity.expenseId` are plain strings with no `@relation`. The schema defines three enums: `SplitMode`, `RecurrenceRule` and `ActivityType`. **All money is stored as `Int` in minor units** (cents). The group's currency is stored as `currency` (a symbol) and `currencyCode` (an ISO-4217 code). `expenseDate` is a date-only (`@db.Date`) value that reaches JavaScript as UTC midnight.

**Existing request trace: "add an expense"**

| # | Layer | File and function |
|---|---|---|
| 1 | Page | `src/app/groups/[groupId]/expenses/create/page.tsx` renders `CreateExpenseForm` |
| 2 | React form | `src/app/groups/[groupId]/expenses/create-expense-form.tsx` creates `expenseId = randomId()` and renders `<ExpenseForm>` |
| 3 | Client validation | `src/app/groups/[groupId]/expenses/expense-form.tsx`: `useForm({ resolver: zodResolver(expenseFormSchema) })`; `submit()` converts the amount with `amountAsMinorUnits()` (`src/lib/utils.ts`) and then calls `onSubmit` |
| 4 | tRPC client | `trpc.groups.expenses.create.useMutation()` → `createExpenseMutateAsync({ groupId, expenseFormValues, participantId, expenseId })` (`src/trpc/client.tsx`, `httpBatchLink` + superjson) |
| 5 | HTTP / router | `POST /api/trpc/groups.expenses.create` → `src/app/api/trpc/[trpc]/route.ts` (`fetchRequestHandler`) → `_app.ts` → `routers/groups/index.ts` → `routers/groups/expenses/index.ts` |
| 6 | Server validation | `src/trpc/routers/groups/expenses/create.procedure.ts`: `.input(z.object({ groupId, expenseFormValues: expenseFormSchema, participantId, expenseId: regex }))`. Invalid input is rejected with `BAD_REQUEST` |
| 7 | Business logic | `createExpense()` in `src/lib/api.ts`: `getGroup()` checks that the group exists and that every participant belongs to it, `logActivity(CREATE_EXPENSE)` runs, and `createPayloadForNewRecurringExpenseLink()` builds the recurring link |
| 8 | Prisma | `prisma.expense.create({ data: { ..., paidFor: { createMany }, documents: { createMany }, recurringExpenseLink } })` via `src/lib/prisma.ts` |
| 9 | PostgreSQL | `INSERT` into `Activity`, `Expense`, `ExpensePaidFor`, optionally `ExpenseDocument` and `RecurringExpenseLink` |
| 10 | Response | `{ expenseId }` is returned; the client calls `utils.groups.expenses.invalidate()` and `utils.groups.stats.invalidate()`, then `router.push('/groups/{id}')` |

## 2. Existing code I will change

**Existing files to modify**

| File | Purpose today → planned change |
|---|---|
| `prisma/schema.prisma` | Defines the database models. **Change:** add `monthlyBudget Int?` to `Group`. |
| `src/lib/schemas.ts` | Shared Zod schemas. **Change:** add `monthlyBudgetSchema` (server) and a form schema for decimal input. |
| `src/lib/api.ts` | Data access and domain operations. **Change:** add `updateGroupMonthlyBudget()`. |
| `src/trpc/routers/groups/index.ts` | Registers the `groups.*` procedures. **Change:** register `updateMonthlyBudget`. |
| `src/trpc/routers/groups/stats/overview.procedure.ts` | The single data loader for the Stats page. **Change:** accept an optional `currentMonth` input and return a `monthlyBudget` status. |
| `src/app/groups/[groupId]/edit/edit-group.tsx` | Settings tab client component. **Change:** render the new budget form under `GroupForm`. |
| `src/app/groups/[groupId]/stats/page.client.tsx` | Composes the Stats cards. **Change:** pass `currentMonth` and render the budget card. |
| `messages/en-US.json` | English UI strings; other locales fall back to it through `deepmerge` in `src/i18n/request.ts`. **Change:** add the budget strings. |
| `package.json` | Defines the npm scripts. **Change:** register `"seed:demo": "tsx ./src/scripts/seedDemo.ts"`, following the existing `generate-currency-data` entry. No new dependency is needed because `tsx` and `dotenv` are already installed. |

**Proposed new files**

| File | Purpose |
|---|---|
| `prisma/migrations/<timestamp>_add_group_monthly_budget/migration.sql` | Generated by `prisma migrate dev`. Adds one nullable column. |
| `src/lib/monthly-budget.ts` | Pure function `getMonthlyBudgetStatus()`. |
| `src/lib/monthly-budget.test.ts` | Jest unit tests for the calculation and month boundaries. |
| `src/trpc/routers/groups/updateMonthlyBudget.procedure.ts` | The new mutation. |
| `src/app/groups/[groupId]/edit/monthly-budget-form.tsx` | The budget card on the Settings tab. |
| `src/app/groups/[groupId]/stats/monthly-budget.tsx` | The budget card on the Stats tab. |
| `src/scripts/seedDemo.ts` | Idempotent `npm run seed:demo` script that creates the `final-demo` group (see §4, Demo data). |
| `src/trpc/routers/groups/updateMonthlyBudget.procedure.test.ts` | Procedure-level tests that the server rejects invalid budgets (through `appRouter.createCaller`). |
| `src/trpc/routers/groups/stats/overview.procedure.test.ts` | Procedure-level test that the `from`/`to` range does not change the budget summary. |

Tests will also be added to the existing `src/lib/schemas.test.ts` and `src/lib/api.test.ts`. An e2e spec in `e2e/` is optional. The full list is in §4, Test plan.

## 3. Requirements

| ID | Requirement | Acceptance criterion (Given / When / Then) |
|---|---|---|
| **FR-01** | A user can set, change or clear one monthly budget per group from the Settings tab. | **Given** a USD group with no budget, **when** the user enters `500.00` on Settings and saves, **then** `Group.monthlyBudget` is `50000` and reloading Settings shows `500.00`. Clearing the field and saving stores `NULL`. |
| **FR-02** | The server rejects invalid budget values. | **Given** any group, **when** `groups.updateMonthlyBudget` is called with `-100`, `0`, `12.5`, `"abc"` or `1_000_000_001`, **then** it fails with `BAD_REQUEST` and the stored value does not change. |
| **FR-03** | The Stats tab shows the budget, this month's spending, the remaining amount and a progress bar. | **Given** a budget of $500 and non-reimbursement expenses of $60 and $140 dated this month, **when** the user opens Stats, **then** the card shows Budget $500.00, Spent $200.00, Remaining $300.00 and a bar at 40%. |
| **FR-04** | Spending above the budget is clearly highlighted. | **Given** a budget of $100 and $160 of spending this month, **when** Stats loads, **then** the card shows "Over budget by $60.00" in destructive (red) styling, and the bar is full and also styled as over budget. |
| **FR-05** | Groups without a budget, existing data and spending rules behave correctly. | **Given** a group that existed before the migration, **when** Stats loads, **then** it shows "No monthly budget set" with a link to Settings, and every other card is unchanged. **Given** a $500 reimbursement and a $50 expense from last month, **then** neither is counted in "Spent". |

**NFR-01 (Performance and compatibility):** The budget data arrives in the existing `groups.stats.overview` response, which adds no extra HTTP request or SQL query. The migration only adds a nullable column with no default, so it rewrites no existing rows. After the change, `npm run check-types` and the existing test suite (42 suites, 510 tests at baseline) must still pass.

**Out of scope:** per-category or per-participant budgets; budgets for periods other than a calendar month, or different budgets for different months; carrying unused budget over to the next month; notifications or emails; budget history in the Activity log beyond the existing `UPDATE_GROUP` entry; converting the budget when the group currency changes; setting the budget in the Create Group flow; and any authentication or permission changes.

## 4. Design

### Database
- `Group.monthlyBudget Int?`: nullable, no default. `NULL` means "no budget".
- Units: **minor units of the group currency**, the same as `Expense.amount` (for example `50000` = $500.00 and `5000` = ¥5000). The client converts with `amountAsMinorUnits()` and displays with `formatCurrency()` and `getCurrencyFromGroup()`.
- Migration: `npx prisma migrate dev --name add_group_monthly_budget`. Expected SQL: `ALTER TABLE "Group" ADD COLUMN "monthlyBudget" INTEGER;`. No existing migration is edited.
- `getGroup()` uses `findUnique` without `select`, so `groups.get` and `groups.getDetails` will return the new field automatically. The CSV and JSON exports use an explicit `select` and stay unchanged.

### API (tRPC)
- **New (proposed) mutation `groups.updateMonthlyBudget`.** Input: `z.object({ groupId: z.string().min(1), monthlyBudget: monthlyBudgetSchema, participantId: z.string().optional() })`, where `monthlyBudgetSchema = z.number().int('budgetInteger').positive('budgetPositive').max(10_000_000_00, 'amountTenMillion').nullable()`. The upper limit is the same as the expense amount limit. The mutation calls `updateGroupMonthlyBudget()`, which reuses `getGroup()` for the existence check (the same as `updateGroup`), logs `ActivityType.UPDATE_GROUP` and then calls `prisma.group.update`. I chose a separate procedure over adding the field to `groupFormSchema` so that `groups.create` and `groups.update` stay untouched; `groups.update` contains the participant sync logic.
- **Modified (existing) query `groups.stats.overview`.** New optional input `currentMonth: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).optional()`. New output field `monthlyBudget: { budget, spent, remaining, percentUsed, isOverBudget } | null`. It is computed from **`allExpenses`, not the range-filtered `expenses`**, so the card does not depend on the Stats range selector. The existing `recurring` card works the same way.

### Business logic: `getMonthlyBudgetStatus(budget, expenses, month)` in `src/lib/monthly-budget.ts`
- If `budget === null`, return `null`.
- `spent` = sum of `amount` over expenses where `!isReimbursement` **and** `expenseDate.toISOString().slice(0, 7) === month`. This uses the same month key and exclusion rule as the existing `getSpendingOverTime()` and `getExpensesByMonth()` in `src/lib/totals.ts`.
- `remaining = budget − spent`. It is negative when over budget and larger than `budget` when net spending is negative.
- `isOverBudget = spent > budget`. Spending **exactly equal** to the budget is *not* over budget: `remaining = 0` and `percentUsed = 100`.
- `percentUsed = Math.round(spent / budget × 100)`. It is **not clamped**, so it can exceed 100 (for example 160) or be negative.
- **Bar width only:** `barWidth = Math.min(100, Math.max(0, percentUsed))`, so the bar stays between 0% and 100%. All numbers and text use the unclamped `spent`, `remaining` and `percentUsed`. Example: budget $100 and net spending −$20 gives a 0% bar, text "Spent −$20.00 · Remaining $120.00 · −20% used", and no over-budget highlight.
- Negative-amount expenses (income or refunds) reduce `spent`, so net spending can be negative. This matches `amount` in `getMonthlyCategorySpending()` and `getTotalGroupSpending()`.

**Month boundaries.** `expenseDate` is `@db.Date`, so it is timezone-free and arrives as UTC midnight. The month an expense belongs to is therefore its UTC `YYYY-MM`, the same rule `monthly-spending.ts` and `totals.ts` use. Deciding *which* month is "this month" depends on the user's timezone: on 1 March at 01:00 in UTC+3 it is already March locally but still February in UTC. The client therefore sends `currentMonth`, built from local `getFullYear()`/`getMonth()` exactly like the `'thisMonth'` case in `src/app/groups/[groupId]/stats/stats-range.ts`. The server falls back to the current UTC month when the client sends none.

**Exclusions.** Reimbursements (`isReimbursement = true`, the "settle up" transfers created from Balances) are excluded, consistent with every Stats total. Recurring expenses count once they have been materialized as `Expense` rows; `getGroupExpenses()` already calls `createRecurringExpenses()`. Future-dated expenses inside the current month count, because they belong to the calendar month.

### UI
- **Settings (`/groups/[groupId]/edit`):** a new "Monthly budget" card below the existing `GroupForm`. It has one numeric input with the group currency symbol, a Save button (`SubmitButton`) and a Clear button. It shows field-level errors through react-hook-form and `zodResolver`. On success it calls `utils.groups.invalidate()` and shows a toast.
- **Stats (`/groups/[groupId]/stats`):** a new card placed between `SummaryStats` and the Totals card. It is labelled with the current month name and stays visible whatever the range selector is set to. The progress bar reuses the `StatBar` pattern (`stats/stat-bar.tsx`) with `bg-destructive` when over budget. Its width is `barWidth`, clamped to 0–100%, while the text shows the unclamped values. Over budget is signalled by text as well as colour.

```
┌─ Monthly budget — December 2026 ───────────────────────┐
│ Budget            Spent             Remaining          │
│ $500.00           $200.00           $300.00            │
│ [████████████░░░░░░░░░░░░░░░░░░]  40% used             │
└────────────────────────────────────────────────────────┘
┌─ Monthly budget — December 2026 ───────────────────────┐
│ Budget $100.00 · Spent $160.00                         │
│ [██████████████████████████████]  160%  ⚠ OVER BUDGET  │
│ Over budget by $60.00                       (red text) │
└────────────────────────────────────────────────────────┘
┌─ Monthly budget ───────────────────────────────────────┐
│ No monthly budget set.  [Set a budget in Settings →]   │
└────────────────────────────────────────────────────────┘
```

### Demo data: `npm run seed:demo` (proposed)
- **Registration:** `"seed:demo": "tsx ./src/scripts/seedDemo.ts"` in `package.json`.
- **Environment:** the script loads `.env` with `import 'dotenv/config'`, because `src/lib/prisma.ts` reads `POSTGRES_PRISMA_URL`. It reuses the `prisma` singleton. `tsx` resolves the `@/*` alias from `tsconfig.json`. The migration must already be applied.
- **Data:**
  - Group `id = 'final-demo'`, name "CIS 285 Final Demo", currency `$` / `USD`, `monthlyBudget = 50000` ($500.00).
  - Participants with fixed IDs `final-demo-alice`, `final-demo-bob` and `final-demo-charlie`.
  - Expenses with fixed IDs `final-demo-exp-1` to `final-demo-exp-6`, split `EVENLY` across all three. Dates are computed **when the script runs**, so the current-month rows always fall in the current UTC month:
    - Current month: Groceries $180 (category 9), Dining Out $95 (8), Utilities $140 (36) and Gas/Fuel $145 (31). They total **$560**, which is over the budget by **$60** and shows the highlight.
    - A reimbursement of $50 (`isReimbursement: true`, category 1 "Payment"), which must be excluded.
    - A $200 Rent expense (18) dated in the previous month, which must be excluded.
  - To show the under-budget state live, raise the budget to $700 on Settings: Spent $560, Remaining $140, 80%.
- **Idempotency:** everything runs in one `prisma.$transaction`:
  1. `group.upsert` on `id = 'final-demo'` sets the fields.
  2. `participant.upsert` runs for each fixed ID.
  3. `expense.deleteMany({ where: { groupId: 'final-demo' } })` runs; `ExpensePaidFor` rows go with it through the cascade.
  4. `expense.create` recreates the six fixed-ID expenses.

  A second run leaves exactly 1 group, 3 participants and 6 expenses. The script only touches rows of group `final-demo`. It writes no `Activity` rows, so repeated runs do not add log entries. It prints the group URL `/groups/final-demo`.
- **Known limitation:** re-running resets any edits made to the demo group's expenses or budget.

### Test plan (Jest; written before or with the implementation)

| # | Case | Level / file | Expected |
|---|---|---|---|
| T1 | Spending below budget | `monthly-budget.test.ts` | Budget 50000, spent 20000: `remaining 30000`, `percentUsed 40`, `isOverBudget false`, bar 40% |
| T2 | Spending exactly equal to budget | `monthly-budget.test.ts` | Spent 50000: `remaining 0`, `percentUsed 100`, `isOverBudget false` |
| T3 | Spending above budget | `monthly-budget.test.ts` | Budget 10000, spent 16000: `remaining −6000`, `percentUsed 160`, `isOverBudget true`, bar clamped to 100 |
| T4 | Negative net spending (refunds) | `monthly-budget.test.ts` | Budget 10000, expenses +3000 and −5000: `spent −2000`, `remaining 12000`, `percentUsed −20`, `isOverBudget false`, bar clamped to 0 |
| T5 | No configured budget | `monthly-budget.test.ts` and `overview.procedure.test.ts` | `budget null` gives `null`; the overview returns `monthlyBudget: null` and the other fields are unchanged |
| T6 | Previous-month expenses and reimbursements are excluded | `monthly-budget.test.ts` | `2026-11-30` and `2027-01-01` expenses are ignored when the month is `2026-12`; a `2026-12-01` expense is counted (UTC boundary); a reimbursement in the same month is ignored |
| T7 | Invalid budget values are rejected | `schemas.test.ts` and `updateMonthlyBudget.procedure.test.ts` | `-100`, `0`, `12.5`, `"abc"`, `NaN` and `10_000_000_01` fail with `BAD_REQUEST`, and `prisma.group.update` is never called; `50000` and `null` are accepted |
| T8 | The Stats date-range selector does not affect the budget summary | `overview.procedure.test.ts` (`createCaller`, mocked `@/lib/api`) | The same expenses queried with no range and with `from`/`to` set to last month return the **same** `monthlyBudget`, while `totalGroupSpendings` differs |
| T9 | Seed script is idempotent (manual) | Run `npm run seed:demo` twice | Exactly 1 group, 3 participants and 6 expenses exist; Stats shows Budget $500, Spent $560, Over by $60 |

After the change, the baseline of 42 suites and 510 tests must still pass, and `npm run check-types` must report no errors.

**Sequence diagram:** [`design/final/sequence.puml`](../../design/final/sequence.puml) shows the update flow with the invalid-input rejection path, the Stats display flow (including bar clamping) and the demo seed. All proposed names are marked «PROPOSED».

### Decisions for review
1. A separate `updateMonthlyBudget` procedure rather than extending `groupFormSchema`.
2. Budget status added to `stats.overview` rather than a new `stats.monthlyBudget` query.
3. A budget of `0` is rejected and "no budget" is `NULL`.
4. "This month" is taken from the client's local timezone, with a UTC fallback on the server.
5. If the group currency changes to one with different decimal places (USD → JPY), the stored minor-unit budget is not converted. Expenses already behave this way.
6. There is no authentication; anyone with the group URL can change the budget. Every other group setting works the same way.
7. The demo seed keeps itself idempotent by deleting and recreating the `final-demo` group's expenses, so manual edits to the demo group are lost when it is re-run. Its dates use the current UTC month. On the first or last day of a month, a browser in a timezone far from UTC may show a different "this month" than the seed assumed.

---

## 5. Implementation notes (Step 3)

Sections 1–4 above are the approved plan and have been left unchanged. This section records what was actually built and where it differs from the plan.

**Migration:** `prisma/migrations/20261209175910_add_group_monthly_budget/migration.sql` contains `ALTER TABLE "Group" ADD COLUMN "monthlyBudget" INTEGER;`. It was generated and applied with `npx prisma migrate dev --name add_group_monthly_budget`, without a reset. Existing groups get `NULL`.

**Files as implemented**

| File | Status | Note |
|---|---|---|
| `prisma/schema.prisma` | Modified | `monthlyBudget Int?` on `Group`. Prisma format realigned the model's columns. |
| `prisma/migrations/20261209175910_add_group_monthly_budget/` | New | As planned. |
| `src/lib/monthly-budget.ts` | New | `getMonthlyBudgetStatus()` as planned. It also exports small helpers: `getLocalMonthKey`, `getUtcMonthKey`, `getExpenseMonthKey`, `getBudgetBarWidth` and `MONTH_KEY_REGEX`. |
| `src/lib/schemas.ts` | Modified | `MONTHLY_BUDGET_MAX`, `monthlyBudgetSchema` and `monthlyBudgetFormSchema`. |
| `src/lib/api.ts` | Modified | `updateGroupMonthlyBudget()`. |
| `src/trpc/routers/groups/updateMonthlyBudget.procedure.ts` | New | As planned. |
| `src/trpc/routers/groups/index.ts` | Modified | Registers `updateMonthlyBudget`. |
| `src/trpc/routers/groups/stats/overview.procedure.ts` | Modified | Optional `currentMonth` input and a `monthlyBudget` output. The status also carries `month`. |
| `src/app/groups/[groupId]/edit/monthly-budget-form.tsx` | New | Settings card. |
| `src/app/groups/[groupId]/edit/edit-group.tsx` | Modified | Renders the card below `GroupForm`. |
| `src/app/groups/[groupId]/stats/monthly-budget.tsx` | New | Stats card, placed between `SummaryStats` and Totals as planned. |
| `src/app/groups/[groupId]/stats/page.client.tsx` | Modified | Sends `currentMonth` and renders the card. |
| `messages/en-US.json` | Modified | `MonthlyBudgetForm.*`, `Stats.Budget.*`, and `SchemaErrors.budgetInteger` / `budgetPositive`. |
| `src/scripts/seedDemo.ts`, `package.json` | New / Modified | `seed:demo`. |
| `src/lib/monthly-budget.test.ts` | New | T1–T6 plus month-boundary and timezone tests. |
| `src/lib/schemas.test.ts` | Modified | T7 (schema level). |
| `src/trpc/routers/groups/updateMonthlyBudget.procedure.test.ts` | New | T7 (procedure level), plus set, update and clear. |
| `src/trpc/routers/groups/stats/overview.procedure.test.ts` | New | T5, T8, the UTC fallback, and malformed month rejection. |

**Differences from the plan, and why**
1. **`src/lib/api.test.ts` was not changed.** `updateGroupMonthlyBudget()` is tested through `updateMonthlyBudget.procedure.test.ts` instead. That test mocks only Prisma, so the real Zod validation and the real `api.ts` function both run in one test.
2. **Procedure tests need two local mocks.** `superjson` and `nanoid` are ESM-only and this Jest setup cannot load them, so each procedure test mocks them with `jest.mock`; `api.test.ts` already does the same for `./random`. `jest.mock` paths are relative because the `@/` alias is rewritten only in import statements. No Jest configuration was changed.
3. **The seed goes slightly beyond the plan:**
   - It also removes participants added to `final-demo` by hand, and resets `deleteAt` to `null`.
   - It never dates an expense in the future: current-month days are capped at today, which on the 1st of a month puts all four on the 1st.
4. **Settings layout:** the budget card sits below the existing group form's Save button. If `ENABLE_GROUP_DELETION` is turned on (it is off by default), the "Delete group" card from the shared `GroupForm` appears above the budget card. `GroupForm` was left unchanged to avoid unrelated changes.
5. **Prisma tooling:** `prisma migrate dev` rewrote a comment in `prisma/migrations/migration_lock.toml`. That change was reverted, and the file is unchanged. Prisma 7 did not regenerate the client automatically, so `npx prisma generate` was run.

## 6. Test results

Environment: GitHub Codespace, branch `feature/zhalgast-final`, 2026-12-09. Jest runs every suite in two timezone projects (America/Los_Angeles and Pacific/Auckland), so each test file counts as two suites.

| Command | Baseline (before) | After implementation |
|---|---|---|
| `npm test` | 42 suites / 510 tests passed | **48 suites / 610 tests passed**, 0 failed, 0 skipped. +3 test files and +50 tests per project; no existing test was changed or removed. |
| `npm run check-types` | 0 errors | **0 errors** |
| `npm run lint` (oxlint) | — | Warnings only, all in pre-existing files; **none in changed files** |
| `npm run check-formatting` | — | **All files pass** |
| `npm run seed:demo` (twice) | — | Both runs exit 0 and print `1 group, 3 participants, 6 expenses` |

New tests per project: `monthly-budget.test.ts` 14, `schemas.test.ts` +14, `updateMonthlyBudget.procedure.test.ts` 13 and `overview.procedure.test.ts` 9. As a sanity check, T7 was re-run with `.positive()` temporarily weakened and T8 with the range-filtered expenses: both failed as expected, and the code was restored.

**Evidence sources.** "Pass" means an automated test or a command run by the AI in this Codespace, with the output recorded in AI_LOG.md Entry 4. "Pass (student-reported)" means a manual browser check done by the student on 2026-12-09; the AI did not observe it. Fresh-Codespace verification on `main` was later completed by the student (see the table below and AI_LOG.md Entry 6). Still not done: the **Playwright e2e suite** (not run).

| Req. | Verification method | Expected behavior | Actual result | Status |
|---|---|---|---|---|
| FR-01 | `updateMonthlyBudget.procedure.test.ts` (set, update, clear); server-side `createCaller` against the real database | `50000` is stored, a new value updates it, `null` clears it, and `UPDATE_GROUP` is logged | Stored 50000, then 70000, then `null`; activity logged | **Pass** |
| FR-01 (UI) | Student browser test: Settings tab → change the budget, save, hard refresh, then Clear | The value persists after reload; Clear removes it | Budget changed to $700 and still saved after a hard refresh; clearing it showed the no-budget message on Stats. The save toast was not reported separately | **Pass (student-reported)** |
| FR-02 | T7: `schemas.test.ts` and `updateMonthlyBudget.procedure.test.ts`; HTTP `POST /api/trpc/groups.updateMonthlyBudget` | `0`, `-100`, `12.5`, `"500"`, `"abc"`, `NaN`, missing and `1000000001` are rejected with `BAD_REQUEST`, and nothing is written | All rejected with `BAD_REQUEST` and `prisma.group.update` never called. Over HTTP `-100`, `12.5` and `"500"` returned 400. Against the real database the stored 50000 was unchanged after each invalid call | **Pass** |
| FR-03 | T1, T2 and the demo case in `monthly-budget.test.ts`; overview through `createCaller` with real Prisma | Budget, spent, remaining and % are returned; spending equal to the budget is not over | T1: 40%. T2: 100%, `isOverBudget false`. Demo: spent 56000, 112% | **Pass** |
| FR-03 (UI) | Student browser test: `/groups/final-demo/stats`, then the budget set to $700 | Budget, spent, remaining or over, %, and the bar | Demo: $500 budget, $560 spent, 112%. At $700: $560 spent, $140 remaining, 80% bar in normal (non-red) styling | **Pass (student-reported)** |
| FR-04 | T3 and `getBudgetBarWidth` tests | 160% is reported unclamped, the bar is clamped to 100, and `isOverBudget true` | As expected | **Pass** |
| FR-04 (UI) | Student browser test: demo group Stats | Red styling plus the "Over budget by $60.00" text | Red $60 over-budget warning displayed | **Pass (student-reported)** |
| FR-05 | T5 (lib and overview), T6, T4, T8 | No budget gives `null` and the other stats are unchanged; previous and next months, the same month last year, and reimbursements are excluded; refunds can make spending negative (bar 0%); the budget does not depend on the range or participant | All as expected in both timezones | **Pass** |
| FR-05 (UI) | Student browser test: Stats after clearing the budget | "No monthly budget is set" message and a link to Settings | No-budget message displayed. Following the Settings link was not reported separately | **Pass (student-reported)** |
| FR-02 (UI) | Student browser test: enter `0` on Settings and save | Validation error; stored budget unchanged | Rejected with a validation error; stored budget unchanged | **Pass (student-reported)** |
| FR-05 / T8 (UI) | Student browser test: change the Stats period selector | The budget card does not change | The current-month summary was unaffected | **Pass (student-reported)** |
| NFR-01 (UI) | Student browser test: the rest of the Stats page | Existing Stats cards are unchanged | Existing Stats components rendered correctly | **Pass (student-reported)** |
| Month boundaries | `monthly-budget.test.ts` and the UTC fallback in `overview.procedure.test.ts` | The 1st and last day count; the client-local month can differ from UTC; the server falls back to the UTC month | As expected in LA and Auckland | **Pass** |
| NFR-01 | Code review of `overview.procedure.ts`; the full suite | No extra request or query; the column is nullable with no default; the baseline still passes | Budget computed from the expenses already loaded; 610/610 tests pass; type check clean | **Pass** |
| Seed (T9) | `npm run seed:demo` twice, then a direct SQL check with `pg` | 1 group (USD, 50000), 3 participants, 6 expenses, 16 split rows; other groups untouched | Exactly as expected. The other group still has 1 expense and `monthlyBudget NULL` | **Pass** |
| Seed result | Overview through `createCaller` against the real database | Budget $500, spent $560, 112%, over by $60 | `{"budget":50000,"spent":56000,"remaining":-6000,"percentUsed":112,"isOverBudget":true}` for no range, a November-only range, participant Bob and the UTC fallback | **Pass** |

**Note on the running dev server (resolved):** the `npm run dev` process that was already running had loaded the Prisma client before the migration, so over HTTP it returned `monthlyBudget: null` for the demo group. The new validation code itself was active: a malformed month returned 400. The same query run with a fresh process returned the correct status. Restarting `npm run dev` fixes this. A new Codespace is not affected, because `post-create.sh` runs `npm ci` (which runs `prisma generate`) before the app starts.

The student confirmed this during manual testing. The first browser check showed no budget because the environment was stale. Regenerating the Prisma client, reseeding the demo and restarting the dev server fixed it, and all the browser checks above were made after that.

### Fresh Codespace on `main` (student-reported)

After pull request [#1](https://github.com/zhako2118/cis285-final-zhalgast/pull/1) was merged into `main` and the repository was renamed to `cis285-final-zhalgast`, the student created a completely new Codespace from `main` and reported the results below. The AI did not observe this Codespace; exact test counts from that run were not reported.

| Check | Expected behavior | Actual result (student-reported) | Status |
|---|---|---|---|
| Automatic environment setup | `post-create.sh` finishes without errors (dependencies, migrations, Prisma client) | Setup completed successfully | **Pass (student-reported)** |
| Application start | The app starts automatically on port 3000 | App started on port 3000 | **Pass (student-reported)** |
| Automatic demo seed | `npm run seed:demo` runs during setup and creates the `final-demo` group | Demo group seeded automatically | **Pass (student-reported)** |
| Monthly Budget card | $500 budget, $560 spent, 112% used, $60 over budget | $500 budget, $560 spent, 112% usage, $60 over budget | **Pass (student-reported)** |
| `npm test` | All suites pass | Completed successfully | **Pass (student-reported)** |
| `npm run check-types` | 0 errors | Completed successfully | **Pass (student-reported)** |

This confirms the expectation stated in the note above: a new Codespace does not hit the stale-Prisma-client issue.
