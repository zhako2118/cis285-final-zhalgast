import {
  getActiveRecurringExpenses,
  getGroup,
  getGroupExpenses,
} from '@/lib/api'
import { appRouter } from '@/trpc/routers/_app'

// jest.mock paths are not rewritten by the @/ alias transform, so use a
// relative path to the same module.
jest.mock('../../../../lib/api', () => ({
  getGroup: jest.fn(),
  getGroupExpenses: jest.fn(),
  getActiveRecurringExpenses: jest.fn(),
}))

// superjson ships as ESM only, which this Jest setup cannot load. A server-side
// caller never serializes, so a stand-in transformer is enough here.
jest.mock('superjson', () => ({
  __esModule: true,
  default: {
    registerCustom: jest.fn(),
    serialize: (value: unknown) => ({ json: value }),
    deserialize: ({ json }: { json: unknown }) => json,
  },
}))

const participants = [
  { id: 'alice', name: 'Alice', groupId: 'group-1' },
  { id: 'bob', name: 'Bob', groupId: 'group-1' },
]

function expense(
  id: string,
  date: string,
  amount: number,
  paidBy: (typeof participants)[number],
  isReimbursement = false,
) {
  return {
    id,
    amount,
    category: { id: 0, grouping: 'Uncategorized', name: 'General' },
    createdAt: new Date(`${date}T12:00:00.000Z`),
    expenseDate: new Date(`${date}T00:00:00.000Z`),
    isReimbursement,
    originalAmount: null,
    originalCurrency: null,
    paidBy: { id: paidBy.id, name: paidBy.name },
    paidFor: participants.map((participant) => ({
      participant: { id: participant.id, name: participant.name },
      shares: 1,
    })),
    splitMode: 'EVENLY' as const,
    recurrenceRule: 'NONE' as const,
    title: id,
    _count: { documents: 0 },
  }
}

const expenses = [
  expense('dec-1', '2026-12-02', 30000, participants[0]),
  expense('dec-2', '2026-12-20', 16000, participants[1]),
  expense('dec-reimbursement', '2026-12-21', 5000, participants[1], true),
  expense('nov-1', '2026-11-15', 20000, participants[0]),
]

function mockGroup(monthlyBudget: number | null) {
  jest.mocked(getGroup).mockResolvedValue({
    id: 'group-1',
    name: 'Group',
    information: null,
    currency: '$',
    currencyCode: 'USD',
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    deleteAt: null,
    monthlyBudget,
    participants,
  })
}

const caller = appRouter.createCaller({})

beforeEach(() => {
  jest.clearAllMocks()
  jest.mocked(getGroupExpenses).mockResolvedValue(expenses)
  jest.mocked(getActiveRecurringExpenses).mockResolvedValue([])
  mockGroup(40000)
})

describe('groups.stats.overview monthly budget', () => {
  it('returns the current-month budget status', async () => {
    const result = await caller.groups.stats.overview({
      groupId: 'group-1',
      currentMonth: '2026-12',
    })

    expect(result.monthlyBudget).toEqual({
      month: '2026-12',
      budget: 40000,
      spent: 46000,
      remaining: -6000,
      percentUsed: 115,
      isOverBudget: true,
    })
  })

  it('T8: is not affected by the date range or participant filters', async () => {
    const unfiltered = await caller.groups.stats.overview({
      groupId: 'group-1',
      currentMonth: '2026-12',
    })
    const lastMonthOnly = await caller.groups.stats.overview({
      groupId: 'group-1',
      currentMonth: '2026-12',
      from: '2026-11-01',
      to: '2026-11-30',
    })
    const withParticipant = await caller.groups.stats.overview({
      groupId: 'group-1',
      currentMonth: '2026-12',
      participantId: 'bob',
      from: '2026-12-15',
      to: '2026-12-31',
    })

    // The range does change the range-dependent stats...
    expect(unfiltered.totalGroupSpendings).toBe(66000)
    expect(lastMonthOnly.totalGroupSpendings).toBe(20000)
    expect(withParticipant.totalGroupSpendings).toBe(16000)
    // ...but never the monthly budget summary.
    expect(lastMonthOnly.monthlyBudget).toEqual(unfiltered.monthlyBudget)
    expect(withParticipant.monthlyBudget).toEqual(unfiltered.monthlyBudget)
  })

  it('T5: returns null for a group without a budget and keeps the other stats', async () => {
    mockGroup(null)

    const result = await caller.groups.stats.overview({
      groupId: 'group-1',
      currentMonth: '2026-12',
    })

    expect(result.monthlyBudget).toBeNull()
    expect(result.totalGroupSpendings).toBe(66000)
    expect(result.summary.expenseCount).toBe(3)
  })

  it('uses the month requested by the client', async () => {
    const result = await caller.groups.stats.overview({
      groupId: 'group-1',
      currentMonth: '2026-11',
    })

    expect(result.monthlyBudget).toMatchObject({
      month: '2026-11',
      spent: 20000,
      isOverBudget: false,
    })
  })

  describe('without a client month', () => {
    afterEach(() => jest.useRealTimers())

    it('falls back to the current UTC month', async () => {
      // 2027-01-01 05:00 in Auckland is still December in UTC.
      jest.useFakeTimers({
        now: new Date('2026-12-31T16:00:00.000Z'),
        doNotFake: [
          'nextTick',
          'queueMicrotask',
          'setImmediate',
          'clearImmediate',
          'setTimeout',
          'clearTimeout',
          'setInterval',
          'clearInterval',
        ],
      })

      const result = await caller.groups.stats.overview({ groupId: 'group-1' })

      expect(result.monthlyBudget?.month).toBe('2026-12')
      expect(result.monthlyBudget?.spent).toBe(46000)
    })
  })

  it.each(['2026-13', '2026-1', 'December', '2026-12-01'])(
    'rejects the malformed month %p with BAD_REQUEST',
    async (currentMonth) => {
      await expect(
        caller.groups.stats.overview({ groupId: 'group-1', currentMonth }),
      ).rejects.toMatchObject({ code: 'BAD_REQUEST' })
      expect(getGroupExpenses).not.toHaveBeenCalled()
    },
  )
})
