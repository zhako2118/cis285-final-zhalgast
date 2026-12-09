/**
 * Demo data for feature F3 (Monthly Budget): `npm run seed:demo`.
 *
 * Creates or resets the group `final-demo` (USD, $500 monthly budget, three
 * participants) with four current-month expenses totalling $560, a $50
 * reimbursement and a $200 expense from the previous month. The Stats tab then
 * shows: Budget $500.00, Spent $560.00, 112% used, over budget by $60.00.
 *
 * Idempotent: every row has a fixed id and the whole reset runs in one
 * transaction, so running it again leaves exactly 1 group, 3 participants and
 * 6 expenses. Only rows of the `final-demo` group are touched.
 *
 * Dates are relative to the moment the script runs (current UTC month), so it
 * keeps working in a new Codespace; re-run it after a month change.
 * The Codespace runs it automatically after `npm ci` (.devcontainer/post-create.sh).
 */
import 'dotenv/config'
import { Prisma } from '@/generated/prisma/client'
import { prisma } from '@/lib/prisma'

const GROUP_ID = 'final-demo'
const MONTHLY_BUDGET = 500_00 // $500.00 in cents

const PARTICIPANTS = [
  { id: 'final-demo-alice', name: 'Alice' },
  { id: 'final-demo-bob', name: 'Bob' },
  { id: 'final-demo-charlie', name: 'Charlie' },
]

// Seeded category ids (prisma/migrations/20240108194443_add_categories).
const CATEGORY = {
  payment: 1,
  diningOut: 8,
  groceries: 9,
  rent: 18,
  gasFuel: 31,
  utilities: 36,
}

type DemoExpense = {
  id: string
  title: string
  amount: number
  categoryId: number
  paidById: string
  expenseDate: Date
  isReimbursement?: boolean
  /** Defaults to everyone. */
  paidFor?: string[]
}

/** A date-only value (UTC midnight), as stored in `Expense.expenseDate`. */
function utcDate(year: number, month: number, day: number) {
  return new Date(Date.UTC(year, month, day))
}

function buildDemoExpenses(now: Date): DemoExpense[] {
  const year = now.getUTCFullYear()
  const month = now.getUTCMonth()
  const today = now.getUTCDate()
  // Spread the expenses over the month without dating any in the future.
  const thisMonth = (day: number) => utcDate(year, month, Math.min(day, today))
  const [alice, bob, charlie] = PARTICIPANTS.map((p) => p.id)

  return [
    {
      id: 'final-demo-exp-1',
      title: 'Groceries',
      amount: 180_00,
      categoryId: CATEGORY.groceries,
      paidById: alice,
      expenseDate: thisMonth(1),
    },
    {
      id: 'final-demo-exp-2',
      title: 'Team dinner',
      amount: 95_00,
      categoryId: CATEGORY.diningOut,
      paidById: bob,
      expenseDate: thisMonth(3),
    },
    {
      id: 'final-demo-exp-3',
      title: 'Utilities bill',
      amount: 140_00,
      categoryId: CATEGORY.utilities,
      paidById: charlie,
      expenseDate: thisMonth(5),
    },
    {
      id: 'final-demo-exp-4',
      title: 'Gas for road trip',
      amount: 145_00,
      categoryId: CATEGORY.gasFuel,
      paidById: alice,
      expenseDate: thisMonth(7),
    },
    {
      // Excluded from budget spending: a settle-up payment.
      id: 'final-demo-exp-5',
      title: 'Reimbursement',
      amount: 50_00,
      categoryId: CATEGORY.payment,
      paidById: bob,
      expenseDate: thisMonth(8),
      isReimbursement: true,
      paidFor: [alice],
    },
    {
      // Excluded from budget spending: previous calendar month.
      id: 'final-demo-exp-6',
      title: 'Last month rent share',
      amount: 200_00,
      categoryId: CATEGORY.rent,
      paidById: charlie,
      expenseDate: utcDate(year, month - 1, 15),
    },
  ]
}

async function seedDemo(now = new Date()) {
  const expenses = buildDemoExpenses(now)
  const participantIds = PARTICIPANTS.map((p) => p.id)
  const groupData = {
    name: 'CIS 285 Final Demo',
    information:
      'Demo group for the Monthly Budget feature. Reset it with `npm run seed:demo`.',
    currency: '$',
    currencyCode: 'USD',
    monthlyBudget: MONTHLY_BUDGET,
    deleteAt: null,
  }

  await prisma.$transaction(async (tx) => {
    await tx.group.upsert({
      where: { id: GROUP_ID },
      create: { id: GROUP_ID, ...groupData },
      update: groupData,
    })

    // Reset the demo group's expenses (ExpensePaidFor and RecurringExpenseLink
    // rows cascade) and any participants added to it by hand.
    await tx.expense.deleteMany({ where: { groupId: GROUP_ID } })
    await tx.participant.deleteMany({
      where: { groupId: GROUP_ID, id: { notIn: participantIds } },
    })

    for (const participant of PARTICIPANTS) {
      await tx.participant.upsert({
        where: { id: participant.id },
        create: { ...participant, groupId: GROUP_ID },
        update: { name: participant.name, groupId: GROUP_ID },
      })
    }

    for (const expense of expenses) {
      const data: Prisma.ExpenseCreateInput = {
        id: expense.id,
        group: { connect: { id: GROUP_ID } },
        title: expense.title,
        amount: expense.amount,
        category: { connect: { id: expense.categoryId } },
        paidBy: { connect: { id: expense.paidById } },
        expenseDate: expense.expenseDate,
        isReimbursement: expense.isReimbursement ?? false,
        splitMode: 'EVENLY',
        paidFor: {
          createMany: {
            // The expense form stores 100 per participant for even splits.
            data: (expense.paidFor ?? participantIds).map((participantId) => ({
              participantId,
              shares: 100,
            })),
          },
        },
      }
      await tx.expense.create({ data })
    }
  })

  const [groups, participants, expenseCount] = await Promise.all([
    prisma.group.count({ where: { id: GROUP_ID } }),
    prisma.participant.count({ where: { groupId: GROUP_ID } }),
    prisma.expense.count({ where: { groupId: GROUP_ID } }),
  ])
  console.log(
    `Seeded demo group "${GROUP_ID}": ${groups} group, ${participants} participants, ${expenseCount} expenses, budget $${MONTHLY_BUDGET / 100}.`,
  )
  console.log(`Open /groups/${GROUP_ID}/stats to see the monthly budget.`)
}

seedDemo()
  .catch((error) => {
    console.error('seed:demo failed:', error)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
