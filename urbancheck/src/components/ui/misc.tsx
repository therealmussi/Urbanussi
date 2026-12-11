import { useState } from 'react'
import { cn } from '@/lib/cn'
import { Button } from './button'
import { t } from '@/i18n/it'

export function Expandable({
  summary,
  children,
  testId,
}: {
  summary: string
  children: React.ReactNode
  testId?: string
}) {
  const [open, setOpen] = useState(false)
  return (
    <div>
      <button
        type="button"
        data-testid={testId}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
      >
        {open ? '▾' : '▸'} {summary}
      </button>
      {open ? <div className={cn('mt-2 space-y-1 rounded-md bg-muted p-3 text-xs')}>{children}</div> : null}
    </div>
  )
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string
  description?: string
  action?: React.ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-white px-6 py-12 text-center">
      <p className="text-sm font-medium text-foreground">{title}</p>
      {description ? <p className="max-w-md text-sm text-muted-foreground">{description}</p> : null}
      {action}
    </div>
  )
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string
  description?: string
  actions?: React.ReactNode
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description ? <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
    </div>
  )
}

export function ConfirmButton({
  message,
  onConfirm,
  label,
  variant = 'destructive',
  size = 'sm',
  testId,
}: {
  message: string
  onConfirm: () => void
  label: string
  variant?: 'destructive' | 'outline' | 'ghost' | 'secondary' | 'default'
  size?: 'sm' | 'default' | 'lg' | 'icon'
  testId?: string
}) {
  const [confirming, setConfirming] = useState(false)
  return confirming ? (
    <span className="inline-flex items-center gap-1">
      <span className="text-xs text-muted-foreground">{message}</span>
      <Button size="sm" variant="destructive" onClick={onConfirm} data-testid={testId ? `${testId}-confirm` : undefined}>
        {t('common.confirm')}
      </Button>
      <Button size="sm" variant="ghost" onClick={() => setConfirming(false)}>
        {t('common.cancel')}
      </Button>
    </span>
  ) : (
    <Button size={size} variant={variant} onClick={() => setConfirming(true)} data-testid={testId}>
      {label}
    </Button>
  )
}
