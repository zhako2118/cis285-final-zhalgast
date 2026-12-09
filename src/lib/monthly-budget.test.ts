import {
  getBudgetBarWidth,
  getExpenseMonthKey,
  getLocalMonthKey,
  getMonthlyBudgetStatus,
  getUtcMonthKey,
  MONTH_KEY_REGEX,
  MonthlyBudgetExpense,
} from './monthly-budget'

// Expense dates are date-only values, which Prisma returns as UTC midnight.
function expense(
  date: string,
  amount: number,
  isReimbursement = false,
): MonthlyBudgetExpense {
  return {
    amount,
    expenseDate: new Date(`${date}T00:00:00.000Z`),
    isReimbursement,
  }
}

const MONTH = '2026-12'

describe('getMonthlyBudgetStatus', () => {
  it('T1: reports spending below the budget', () => {
    const status = getMonthlyBudgetStatus(
      50000,
      [expense('2026-12-03', 6000), expense('2026-12-10', 14000)],
      MONTH,
    )

    expect(status).toEqual({
      month: MONTH,
      budget: 50000,
      spent: 20000,
      remaining: 30000,
      percentUsed: 40,
      isOverBudget: false,
    })
    expect(getBudgetBarWidth(status!.percentUsed)).toBe(40)
  })

  it('T2: does not treat spending exactly equal to the budget as over budget', () => {
    const status = getMonthlyBudgetStatus(
      50000,
      [expense('2026-12-01', 30000), expense('2026-12-31', 20000)],
      MONTH,
    )

    expect(status).toMatchObject({
      spent: 50000,
      remaining: 0,
      percentUsed: 100,
      isOverBudget: false,
    })
    expect(getBudgetBarWidth(status!.percentUsed)).toBe(100)
  })

  it('T3: reports spending above the budget without clamping the numbers', () => {
    const status = getMonthlyBudgetStatus(
      10000,
      [expense('2026-12-05', 16000)],
      MONTH,
    )

    expect(status).toMatchObject({
      spent: 16000,
      remaining: -6000,
      percentUsed: 160,
      isOverBudget: true,
    })
    // Only the bar is clamped.
    expect(getBudgetBarWidth(status!.percentUsed)).toBe(100)
  })

  it('matches the demo seed: $560 spent against $500 is 112% and $60 over', () => {
    const status = getMonthlyBudgetStatus(
      50000,
      [
        expense('2026-12-02', 18000),
        expense('2026-12-04', 9500),
        expense('2026-12-06', 14000),
        expense('2026-12-08', 14500),
        expense('2026-12-09', 5000, true),
        expense('2026-11-15', 20000),
      ],
      MONTH,
    )

    expect(status).toMatchObject({
      spent: 56000,
      remaining: -6000,
      percentUsed: 112,
      isOverBudget: true,
    })
  })

  it('T4: lets refunds make net spending negative', () => {
    const status = getMonthlyBudgetStatus(
      10000,
      [expense('2026-12-02', 3000), expense('2026-12-03', -5000)],
      MONTH,
    )

    expect(status).toMatchObject({
      spent: -2000,
      remaining: 12000,
      percentUsed: -20,
      isOverBudget: false,
    })
    expect(getBudgetBarWidth(status!.percentUsed)).toBe(0)
  })

  it('T5: returns null when no budget is configured', () => {
    const expenses = [expense('2026-12-02', 3000)]
    expect(getMonthlyBudgetStatus(null, expenses, MONTH)).toBeNull()
    expect(getMonthlyBudgetStatus(undefined, expenses, MONTH)).toBeNull()
  })

  it('reports zero spending for a month without expenses', () => {
    expect(getMonthlyBudgetStatus(50000, [], MONTH)).toMatchObject({
      spent: 0,
      remaining: 50000,
      percentUsed: 0,
      isOverBudget: false,
    })
  })

  it('T6: excludes other months and reimbursements', () => {
    const status = getMonthlyBudgetStatus(
      50000,
      [
        expense('2026-11-30', 20000), // previous month
        expense('2027-01-01', 20000), // next month
        expense('2025-12-15', 20000), // same month, previous year
        expense('2026-12-15', 50000, true), // reimbursement
        expense('2026-12-01', 1000), // first day counts
        expense('2026-12-31', 2000), // last day counts
      ],
      MONTH,
    )

    expect(status).toMatchObject({ spent: 3000, isOverBudget: false })
  })
})

describe('month keys and boundaries', () => {
  // These tests run under both America/Los_Angeles and Pacific/Auckland (see
  // jest.config.ts), so they also check that results do not depend on the
  // process timezone where they must not.

  it('assigns date-only expenses to their calendar month in every timezone', () => {
    expect(getExpenseMonthKey(new Date('2026-12-01T00:00:00.000Z'))).toBe(
      '2026-12',
    )
    expect(getExpenseMonthKey(new Date('2026-11-30T00:00:00.000Z'))).toBe(
      '2026-11',
    )
  })

  it('takes the local month from the local calendar date', () => {
    // Local wall-clock times, whatever the process timezone is.
    expect(getLocalMonthKey(new Date(2026, 11, 31, 23, 59))).toBe('2026-12')
    expect(getLocalMonthKey(new Date(2027, 0, 1, 0, 0))).toBe('2027-01')
    expect(getLocalMonthKey(new Date(2026, 0, 15))).toBe('2026-01')
  })

  it('takes the UTC fallback month from the UTC date', () => {
    expect(getUtcMonthKey(new Date('2026-12-31T23:59:59.999Z'))).toBe('2026-12')
    expect(getUtcMonthKey(new Date('2027-01-01T00:00:00.000Z'))).toBe('2027-01')
  })

  it('lets the client-local month differ from the UTC month at a boundary', () => {
    // 2027-01-01 05:00 in Auckland (UTC+13) is still 2026-12-31 in UTC, and
    // 2026-12-31 20:00 in Los Angeles (UTC-8) is already 2027-01-01 in UTC.
    const instant =
      Intl.DateTimeFormat().resolvedOptions().timeZone === 'Pacific/Auckland'
        ? new Date('2026-12-31T16:00:00.000Z')
        : new Date('2027-01-01T04:00:00.000Z')

    expect(getLocalMonthKey(instant)).not.toBe(getUtcMonthKey(instant))
  })

  it('validates YYYY-MM month keys', () => {
    expect(MONTH_KEY_REGEX.test('2026-12')).toBe(true)
    expect(MONTH_KEY_REGEX.test('2026-01')).toBe(true)
    for (const invalid of [
      '2026-13',
      '2026-00',
      '2026-1',
      '26-12',
      '2026-12-01',
      '',
    ]) {
      expect(MONTH_KEY_REGEX.test(invalid)).toBe(false)
    }
  })
})

describe('getBudgetBarWidth', () => {
  it('clamps the visual width to 0–100%', () => {
    expect(getBudgetBarWidth(-20)).toBe(0)
    expect(getBudgetBarWidth(0)).toBe(0)
    expect(getBudgetBarWidth(55)).toBe(55)
    expect(getBudgetBarWidth(100)).toBe(100)
    expect(getBudgetBarWidth(112)).toBe(100)
  })
})
