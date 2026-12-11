import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/cn'
import type { CheckStatus, SourceVerification, OriginKind } from '@/domain/types'
import { t } from '@/i18n/it'

type BadgeVariant = 'default' | 'success' | 'warning' | 'destructive' | 'muted'

const variants: Record<BadgeVariant, string> = {
  default: 'bg-primary/10 text-primary',
  success: 'bg-green-100 text-green-800',
  warning: 'bg-amber-100 text-amber-800',
  destructive: 'bg-red-100 text-red-800',
  muted: 'bg-muted text-muted-foreground',
}

export function Badge({
  className,
  variant = 'default',
  ...props
}: HTMLAttributes<HTMLSpanElement> & { variant?: BadgeVariant }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold',
        variants[variant],
        className,
      )}
      {...props}
    />
  )
}

export const statusBadgeVariant: Record<CheckStatus, BadgeVariant> = {
  conforme: 'success',
  da_verificare: 'warning',
  non_conforme: 'destructive',
  non_applicabile: 'muted',
  non_calcolabile: 'warning',
}

export function StatusBadge({ status }: { status: CheckStatus }) {
  return (
    <Badge variant={statusBadgeVariant[status]} data-testid={`status-${status}`}>
      {t(`project.resultsSection.status_${status}`)}
    </Badge>
  )
}

export function SourceBadge({ value }: { value: SourceVerification }) {
  const variant: BadgeVariant =
    value === 'verificata' ? 'success' : value === 'da_verificare' ? 'warning' : 'muted'
  return <Badge variant={variant}>{t(`project.parametersSection.source_${value}`)}</Badge>
}

export function OriginBadge({ value }: { value: OriginKind }) {
  return <Badge variant="muted">{t(`project.parametersSection.origin_${value}`)}</Badge>
}
