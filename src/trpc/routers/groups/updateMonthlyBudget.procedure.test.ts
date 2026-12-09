import { prisma } from '@/lib/prisma'
import { MONTHLY_BUDGET_MAX } from '@/lib/schemas'
import { appRouter } from '@/trpc/routers/_app'
import { TRPCError } from '@trpc/server'

// Mock only the database, so the real tRPC input validation and the real
// `updateGroupMonthlyBudget` in src/lib/api.ts run (same approach as
// src/lib/api.test.ts).
// jest.mock paths are not rewritten by the @/ alias transform, so use a
// relative path to the same module.
jest.mock('../../../lib/prisma', () => ({
  prisma: {
    activity: { create: jest.fn() },
    group: { findUnique: jest.fn(), update: jest.fn() },
  },
}))

// nanoid is ESM only as well; src/lib/api.test.ts mocks it the same way.
jest.mock('../../../lib/random', () => ({ randomId: () => 'random-id' }))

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

const mockedPrisma = prisma as unknown as {
  activity: { create: jest.Mock }
  group: { findUnique: jest.Mock; update: jest.Mock }
}

const caller = appRouter.createCaller({})

beforeEach(() => {
  jest.clearAllMocks()
  mockedPrisma.group.findUnique.mockResolvedValue({
    id: 'group-1',
    participants: [],
  })
  mockedPrisma.group.update.mockResolvedValue({})
  mockedPrisma.activity.create.mockResolvedValue({})
})

describe('groups.updateMonthlyBudget', () => {
  it('stores a positive minor-unit budget and logs a group update', async () => {
    await caller.groups.updateMonthlyBudget({
      groupId: 'group-1',
      monthlyBudget: 50000,
      participantId: 'participant-1',
    })

    expect(mockedPrisma.group.update).toHaveBeenCalledWith({
      where: { id: 'group-1' },
      data: { monthlyBudget: 50000 },
    })
    expect(mockedPrisma.activity.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        groupId: 'group-1',
        activityType: 'UPDATE_GROUP',
        participantId: 'participant-1',
      }),
    })
  })

  it('updates an existing budget to a new value', async () => {
    await caller.groups.updateMonthlyBudget({
      groupId: 'group-1',
      monthlyBudget: 70000,
    })

    expect(mockedPrisma.group.update).toHaveBeenCalledWith({
      where: { id: 'group-1' },
      data: { monthlyBudget: 70000 },
    })
  })

  it('clears the budget with null', async () => {
    await caller.groups.updateMonthlyBudget({
      groupId: 'group-1',
      monthlyBudget: null,
    })

    expect(mockedPrisma.group.update).toHaveBeenCalledWith({
      where: { id: 'group-1' },
      data: { monthlyBudget: null },
    })
  })

  it.each([
    ['zero', 0],
    ['a negative amount', -100],
    ['a fractional minor unit', 12.5],
    ['an amount over the limit', MONTHLY_BUDGET_MAX + 1],
    ['a numeric string', '50000'],
    ['a non-numeric string', 'abc'],
    ['NaN', NaN],
    ['a missing value', undefined],
  ])(
    'T7: rejects %s with BAD_REQUEST and writes nothing',
    async (_, monthlyBudget) => {
      const call = caller.groups.updateMonthlyBudget({
        groupId: 'group-1',
        monthlyBudget: monthlyBudget as number,
      })

      await expect(call).rejects.toBeInstanceOf(TRPCError)
      await expect(call).rejects.toMatchObject({ code: 'BAD_REQUEST' })
      expect(mockedPrisma.group.findUnique).not.toHaveBeenCalled()
      expect(mockedPrisma.activity.create).not.toHaveBeenCalled()
      expect(mockedPrisma.group.update).not.toHaveBeenCalled()
    },
  )

  it('rejects an empty group id with BAD_REQUEST', async () => {
    await expect(
      caller.groups.updateMonthlyBudget({ groupId: '', monthlyBudget: 50000 }),
    ).rejects.toMatchObject({ code: 'BAD_REQUEST' })
    expect(mockedPrisma.group.update).not.toHaveBeenCalled()
  })

  it('fails for an unknown group without writing anything', async () => {
    mockedPrisma.group.findUnique.mockResolvedValue(null)

    await expect(
      caller.groups.updateMonthlyBudget({
        groupId: 'missing',
        monthlyBudget: 50000,
      }),
    ).rejects.toThrow('Invalid group ID')
    expect(mockedPrisma.activity.create).not.toHaveBeenCalled()
    expect(mockedPrisma.group.update).not.toHaveBeenCalled()
  })
})
