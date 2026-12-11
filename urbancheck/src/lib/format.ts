import type { QuantityUnit } from '@/domain/types'

const numberFormatter = new Intl.NumberFormat('it-IT', {
  maximumFractionDigits: 2,
})

const percentFormatter = new Intl.NumberFormat('it-IT', {
  maximumFractionDigits: 1,
})

const formulaFormatter = new Intl.NumberFormat('it-IT', {
  maximumFractionDigits: 6,
})

/**
 * Formattazione solo in visualizzazione: il dominio e il motore non arrotondano mai.
 */
export function formatNumber(value: number): string {
  return numberFormatter.format(value)
}

export function formatPercent(value: number): string {
  return `${percentFormatter.format(value)}%`
}

export function formatFormulaNumber(value: number): string {
  return formulaFormatter.format(value)
}

export function formatQuantity(value: number | null, unit: QuantityUnit): string {
  if (value === null) return '—'
  return `${numberFormatter.format(value)} ${unitLabel(unit)}`
}

export function unitLabel(unit: QuantityUnit): string {
  switch (unit) {
    case 'm2':
      return 'm²'
    case 'm3':
      return 'm³'
    case 'm':
      return 'm'
  }
}

/** Converte il testo inserito (virgola o punto decimale) in numero o null. */
export function parseInputNumber(input: string): number | null {
  const trimmed = input.trim().replace(/\s/g, '')
  if (trimmed === '') return null
  const normalized = trimmed.replace(',', '.')
  if (!/^-?\d+(\.\d+)?$/.test(normalized)) return null
  const value = Number(normalized)
  return Number.isFinite(value) ? value : null
}

export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat('it-IT', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(iso))
}

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('it-IT', { dateStyle: 'long' }).format(new Date(iso))
}
