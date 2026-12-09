'use client'

import { StatBar } from '@/app/groups/[groupId]/stats/stat-bar'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Currency } from '@/lib/currency'
import { getBudgetBarWidth, MonthlyBudgetStatus } from '@/lib/monthly-budget'
import { cn, formatCurrency } from '@/lib/utils'
import { AlertTriangle } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import Link from 'next/link'

type Props = {
  groupId: string
  /** `undefined` while loading, `null` when the group has no budget. */
  budget?: MonthlyBudgetStatus | null
  /** The `YYYY-MM` month requested, used for the title while loading. */
  month: string
  currency?: Currency
}

function formatMonth(month: string, locale: string) {
  const [year, monthIndex] = month.split('-').map(Number)
  return new Intl.DateTimeFormat(locale, {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, monthIndex - 1, 1)))
}

/**
 * Stats card comparing this calendar month's group spending with the group's
 * monthly budget (feature F3). It ignores the period selector on purpose.
 */
export function MonthlyBudgetStats({
  groupId,
  budget,
  month,
  currency,
}: Props) {
  const locale = useLocale()
  const t = useTranslations('Stats.Budget')
  const monthLabel = formatMonth(budget?.month ?? month, locale)

  return (
    <Card className="mb-4" data-testid="monthly-budget-card">
      <CardHeader>
        <CardTitle>
          {t('title')} — {monthLabel}
        </CardTitle>
        <CardDescription>
          {t('description', { month: monthLabel })}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {budget === undefined || !currency ? (
          <div className="flex flex-col gap-3">
            <Skeleton className="h-7 w-full" />
            <Skeleton className="h-2 w-full" />
          </div>
        ) : budget === null ? (
          <div className="flex flex-col gap-2 text-sm">
            <p className="text-muted-foreground">{t('notSet')}</p>
            <div>
              <Button variant="link" asChild className="p-0 h-auto">
                <Link href={`/groups/${groupId}/edit`}>{t('setBudget')}</Link>
              </Button>
            </div>
          </div>
        ) : (
          <BudgetSummary status={budget} currency={currency} />
        )}
      </CardContent>
    </Card>
  )
}

function BudgetSummary({
  status,
  currency,
}: {
  status: MonthlyBudgetStatus
  currency: Currency
}) {
  const locale = useLocale()
  const t = useTranslations('Stats.Budget')
  const format = (amount: number) => formatCurrency(currency, amount, locale)
  const barWidth = getBudgetBarWidth(status.percentUsed)
  const over = status.isOverBudget

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-3 gap-2">
        <Figure label={t('budget')} value={format(status.budget)} />
        <Figure
          label={t('spent')}
          value={format(status.spent)}
          destructive={over}
        />
        <Figure
          label={over ? t('overBy') : t('remaining')}
          value={format(over ? -status.remaining : status.remaining)}
          destructive={over}
        />
      </div>
      <div
        role="progressbar"
        aria-label={t('progressLabel')}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={barWidth}
        aria-valuetext={t('percentUsed', { percent: status.percentUsed })}
      >
        <StatBar
          value={barWidth}
          max={100}
          color={over ? 'hsl(var(--destructive))' : 'hsl(var(--chart-1))'}
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span
          className={cn(
            'tabular-nums',
            over ? 'text-destructive font-semibold' : 'text-muted-foreground',
          )}
        >
          {t('percentUsed', { percent: status.percentUsed })}
        </span>
        {over && (
          <span
            role="alert"
            className="flex items-center gap-1 font-semibold text-destructive"
          >
            <AlertTriangle className="w-4 h-4" aria-hidden />
            {t('overBudgetWarning', { amount: format(-status.remaining) })}
          </span>
        )}
      </div>
    </div>
  )
}

function Figure({
  label,
  value,
  destructive = false,
}: {
  label: string
  value: string
  destructive?: boolean
}) {
  return (
    <div>
      <div className="text-sm text-muted-foreground">{label}</div>
      <div
        className={cn(
          'text-lg tabular-nums',
          destructive && 'text-destructive font-semibold',
        )}
      >
        {value}
      </div>
    </div>
  )
}
