import { updateGroupMonthlyBudget } from '@/lib/api'
import { monthlyBudgetSchema } from '@/lib/schemas'
import { baseProcedure } from '@/trpc/init'
import { z } from 'zod'

export const updateMonthlyBudgetProcedure = baseProcedure
  .input(
    z.object({
      groupId: z.string().min(1),
      monthlyBudget: monthlyBudgetSchema,
      participantId: z.string().optional(),
    }),
  )
  .mutation(async ({ input: { groupId, monthlyBudget, participantId } }) => {
    await updateGroupMonthlyBudget(groupId, monthlyBudget, participantId)
  })
