'use client'

import { SubmitButton } from '@/components/submit-button'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { useToast } from '@/components/ui/use-toast'
import { useActiveUser } from '@/lib/hooks'
import {
  monthlyBudgetFormSchema,
  MonthlyBudgetFormValues,
  monthlyBudgetSchema,
} from '@/lib/schemas'
import {
  amountAsMinorUnits,
  formatAmountAsDecimal,
  getCurrencyFromGroup,
} from '@/lib/utils'
import { trpc } from '@/trpc/client'
import { zodResolver } from '@hookform/resolvers/zod'
import { Save } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useForm } from 'react-hook-form'

type Props = {
  group: {
    id: string
    currency: string
    currencyCode: string | null
    monthlyBudget: number | null
  }
}

/**
 * Settings card for the group's monthly budget (feature F3). The amount is
 * typed in major units, converted to minor units like expense amounts, and
 * checked with the same `monthlyBudgetSchema` the server applies.
 */
export function MonthlyBudgetForm({ group }: Props) {
  const t = useTranslations('MonthlyBudgetForm')
  const { toast } = useToast()
  const utils = trpc.useUtils()
  const { mutateAsync } = trpc.groups.updateMonthlyBudget.useMutation()
  const activeUser = useActiveUser(group.id)
  const participantId =
    activeUser && activeUser !== 'None' ? activeUser : undefined

  const currency = getCurrencyFromGroup(group)
  const currencyLabel = currency.code || group.currency

  const form = useForm<MonthlyBudgetFormValues>({
    resolver: zodResolver(monthlyBudgetFormSchema),
    defaultValues: {
      monthlyBudget:
        group.monthlyBudget === null
          ? ''
          : formatAmountAsDecimal(group.monthlyBudget, currency),
    },
  })

  const submit = async ({ monthlyBudget: input }: MonthlyBudgetFormValues) => {
    let monthlyBudget: number | null = null
    if (input !== '') {
      const parsed = monthlyBudgetSchema.safeParse(
        amountAsMinorUnits(Number(input), currency),
      )
      if (!parsed.success) {
        form.setError('monthlyBudget', {
          message: parsed.error.issues[0]?.message,
        })
        return
      }
      monthlyBudget = parsed.data
    }

    try {
      await mutateAsync({ groupId: group.id, monthlyBudget, participantId })
    } catch {
      toast({ title: t('error'), variant: 'destructive' })
      return
    }
    // Refreshes groups.get / getDetails and groups.stats.overview.
    await utils.groups.invalidate()
    toast({ description: t(monthlyBudget === null ? 'cleared' : 'saved') })
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)}>
        <Card className="mt-8 mb-4">
          <CardHeader>
            <CardTitle>{t('title')}</CardTitle>
            <CardDescription>{t('description')}</CardDescription>
          </CardHeader>
          <CardContent>
            <FormField
              control={form.control}
              name="monthlyBudget"
              render={({ field }) => (
                <FormItem className="sm:max-w-xs">
                  <FormLabel>
                    {t('label', { currency: currencyLabel })}
                  </FormLabel>
                  <div className="flex items-baseline gap-2">
                    <span>{currency.symbol}</span>
                    <FormControl>
                      <Input
                        className="text-base"
                        type="text"
                        inputMode="decimal"
                        placeholder={t('placeholder')}
                        {...field}
                      />
                    </FormControl>
                  </div>
                  <FormDescription>{t('fieldDescription')}</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="flex gap-2 mt-4">
              <SubmitButton loadingContent={t('saving')}>
                <Save className="w-4 h-4 mr-2" /> {t('save')}
              </SubmitButton>
              {group.monthlyBudget !== null && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={form.formState.isSubmitting}
                  onClick={() => {
                    form.setValue('monthlyBudget', '')
                    form.clearErrors('monthlyBudget')
                    return form.handleSubmit(submit)()
                  }}
                >
                  {t('clear')}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </form>
    </Form>
  )
}
