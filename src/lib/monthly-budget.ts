/**
 * Monthly budget (feature F3): compares a group's spending in one calendar
 * month against its configured budget.
 *
 * Kept free of server-only imports so the client can share the month helpers.
 * All amounts are integers in minor units of the group currency, the same as
 * `Expense.amount`.
 */

/** A `YYYY-MM` calendar month, e.g. `2026-12`. */
export const MONTH_KEY_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/

export type MonthlyBudgetExpense = {
  amount: number
  expenseDate: Date
  isReimbursement: boolean
}

export type MonthlyBudgetStatus = {
  /** The `YYYY-MM` month the status was computed for. */
  month: string
  budget: number
  /** Net non-reimbursement spending in the month. Can be negative. */
  spent: number
  /** `budget - spent`: negative when over budget. */
  remaining: number
  /** `spent / budget` as a rounded percentage. Not clamped. */
  percentUsed: number
  /** Strictly over: spending equal to the budget is not over budget. */
  isOverBudget: boolean
}

/**
 * The month an expense belongs to. `expenseDate` is a date-only column that
 * reaches JavaScript as UTC midnight, so its UTC year and month are its
 * calendar month in every timezone (same rule as `getSpendingOverTime`).
 */
export function getExpenseMonthKey(expenseDate: Date): string {
  return expenseDate.toISOString().slice(0, 7)
}

/**
 * The current month in the user's local timezone, matching the `thisMonth`
 * period of the Stats range selector (`stats-range.ts`). Used by the client.
 */
export function getLocalMonthKey(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

/** The current month in UTC. The server's fallback when no month is given. */
export function getUtcMonthKey(now = new Date()): string {
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`
}

/**
 * Computes the budget status for `month`, or `null` when the group has no
 * budget. Reimbursements are excluded and negative amounts (refunds, income)
 * reduce spending, consistent with the other spending totals.
 */
export function getMonthlyBudgetStatus(
  budget: number | null | undefined,
  expenses: MonthlyBudgetExpense[],
  month: string,
): MonthlyBudgetStatus | null {
  if (budget === null || budget === undefined) return null

  let spent = 0
  for (const expense of expenses) {
    if (expense.isReimbursement) continue
    if (getExpenseMonthKey(expense.expenseDate) !== month) continue
    spent += expense.amount
  }

  return {
    month,
    budget,
    spent,
    remaining: budget - spent,
    // The API only stores positive budgets; guard anyway against a bad row.
    percentUsed: budget > 0 ? Math.round((spent / budget) * 100) : 0,
    isOverBudget: spent > budget,
  }
}

/**
 * Width of the progress bar, in percent. Only the visual bar is clamped to
 * 0–100; the numbers shown next to it use the unclamped values.
 */
export function getBudgetBarWidth(percentUsed: number): number {
  return Math.min(100, Math.max(0, percentUsed))
}
