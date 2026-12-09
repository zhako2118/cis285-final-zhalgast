import {
  expenseFormSchema,
  MONTHLY_BUDGET_MAX,
  monthlyBudgetFormSchema,
  monthlyBudgetSchema,
} from './schemas'

function byAmountExpense(amount: string, shares: string[]) {
  return {
    expenseDate: new Date('2026-09-01'),
    title: 'Dinner',
    amount,
    paidBy: 'a',
    splitMode: 'BY_AMOUNT',
    saveDefaultSplittingOptions: false,
    isReimbursement: false,
    paidFor: shares.map((shares, i) => ({ participant: `p${i}`, shares })),
  }
}

function issueMessages(input: unknown): string[] {
  const result = expenseFormSchema.safeParse(input)
  return result.success ? [] : result.error.issues.map((i) => i.message)
}

describe('expenseFormSchema, split by amount', () => {
  it('accepts amounts that add up to the expense amount', () => {
    expect(
      issueMessages(
        byAmountExpense('524.34', [
          '110.11',
          '209.74',
          '104.87',
          '89.14',
          '10.48',
        ]),
      ),
    ).toEqual([])
  })

  it('rejects amounts one cent off', () => {
    expect(
      issueMessages(
        byAmountExpense('524.34', [
          '110.11',
          '209.74',
          '104.87',
          '89.14',
          '10.49',
        ]),
      ),
    ).toEqual(['amountSum'])
  })

  it('sums amounts typed with a decimal comma', () => {
    expect(
      issueMessages(byAmountExpense('100', ['50', '30', '20,00'])),
    ).toEqual([])
  })

  it('reports an emptied amount instead of throwing on it', () => {
    expect(issueMessages(byAmountExpense('100', ['60', '']))).toEqual([
      'noZeroShares',
      'amountSum',
    ])
  })
})

describe('monthlyBudgetSchema (server-side budget validation)', () => {
  it('accepts positive whole minor-unit amounts up to the limit', () => {
    for (const value of [1, 50000, MONTHLY_BUDGET_MAX]) {
      expect(monthlyBudgetSchema.safeParse(value)).toEqual({
        success: true,
        data: value,
      })
    }
  })

  it('accepts null to clear the budget', () => {
    expect(monthlyBudgetSchema.safeParse(null)).toEqual({
      success: true,
      data: null,
    })
  })

  it.each([
    ['zero', 0, 'budgetPositive'],
    ['a negative amount', -100, 'budgetPositive'],
    ['a fractional minor unit', 12.5, 'budgetInteger'],
    ['an amount over the limit', MONTHLY_BUDGET_MAX + 1, 'amountTenMillion'],
  ])('rejects %s', (_, value, message) => {
    const result = monthlyBudgetSchema.safeParse(value)
    expect(result.success).toBe(false)
    expect(result.error?.issues.map((issue) => issue.message)).toContain(
      message,
    )
  })

  it.each([
    ['a numeric string', '50000'],
    ['a non-numeric string', 'abc'],
    ['NaN', NaN],
    ['Infinity', Infinity],
    ['undefined', undefined],
    ['a boolean', true],
  ])('rejects %s', (_, value) => {
    expect(monthlyBudgetSchema.safeParse(value).success).toBe(false)
  })
})

describe('monthlyBudgetFormSchema (settings form input)', () => {
  function messages(monthlyBudget: string): string[] {
    const result = monthlyBudgetFormSchema.safeParse({ monthlyBudget })
    return result.success ? [] : result.error.issues.map((i) => i.message)
  }

  it('accepts a decimal amount or an empty field', () => {
    expect(messages('500.00')).toEqual([])
    expect(messages(' 12.5 ')).toEqual([])
    expect(messages('')).toEqual([])
  })

  it('rejects non-numeric, zero and negative input', () => {
    expect(messages('abc')).toContain('invalidNumber')
    expect(messages('0')).toContain('budgetPositive')
    expect(messages('-5')).toContain('budgetPositive')
  })
})
