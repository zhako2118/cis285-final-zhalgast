import {
  getActiveRecurringExpenses,
  getGroup,
  getGroupExpenses,
} from '@/lib/api'
import {
  getMonthlyBudgetStatus,
  getUtcMonthKey,
  MONTH_KEY_REGEX,
} from '@/lib/monthly-budget'
import { getMonthlyCategorySpending } from '@/lib/monthly-spending'
import {
  filterExpensesByDateRange,
  getRecurringSpending,
  getSpendingByCategory,
  getSpendingByParticipant,
  getSpendingOverTime,
  getSpendingSummary,
  getTotalActiveUserPaidFor,
  getTotalActiveUserShare,
  getTotalGroupSpending,
} from '@/lib/totals'
import { baseProcedure } from '@/trpc/init'
import { z } from 'zod'

/**
 * Single data-loader for the whole stats page. Fetches the group's expenses
 * once and derives every stats section from them, so loading the page (and
 * changing the date range) costs one request instead of one per card.
 *
 * Recurring stats are range-independent (they reflect the currently active
 * subscriptions) and come from a separate query.
 *
 * The monthly budget is range- and participant-independent too: it always
 * covers the whole group's spending in `currentMonth` (the client's local
 * `YYYY-MM`, falling back to the current UTC month), so it is computed from
 * the unfiltered expenses.
 */
export const getStatsOverviewProcedure = baseProcedure
  .input(
    z.object({
      groupId: z.string().min(1),
      participantId: z.string().optional(),
      from: z.string().optional(),
      to: z.string().optional(),
      currentMonth: z.string().regex(MONTH_KEY_REGEX).optional(),
    }),
  )
  .query(async ({ input }) => {
    const { groupId, participantId, from, to, currentMonth } = input
    // getGroupExpenses and getActiveRecurringExpenses both materialize due
    // recurring frames; run them sequentially so the two passes don't race
    // each other (the second is a no-op once the first has materialized).
    const [group, allExpenses] = await Promise.all([
      getGroup(groupId),
      getGroupExpenses(groupId),
    ])
    const recurringExpenses = await getActiveRecurringExpenses(groupId)

    const expenses = filterExpensesByDateRange(allExpenses, from, to)
    const participants = group?.participants ?? []

    return {
      totalGroupSpendings: getTotalGroupSpending(expenses),
      totalParticipantSpendings:
        participantId !== undefined
          ? getTotalActiveUserPaidFor(participantId, expenses)
          : undefined,
      totalParticipantShare:
        participantId !== undefined
          ? getTotalActiveUserShare(participantId, expenses)
          : undefined,
      summary: getSpendingSummary(expenses),
      months: getSpendingOverTime(expenses),
      monthlyCategorySpending: getMonthlyCategorySpending(expenses, {
        grouping: 'category',
        from,
        to,
      }),
      participants: getSpendingByParticipant(participants, expenses),
      categories: getSpendingByCategory(expenses),
      recurring: getRecurringSpending(recurringExpenses),
      monthlyBudget: getMonthlyBudgetStatus(
        group?.monthlyBudget,
        allExpenses,
        currentMonth ?? getUtcMonthKey(),
      ),
    }
  })
