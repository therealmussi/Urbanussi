import { useEffect, useState } from 'react'
import { Input, Label, FieldError } from '@/components/ui/input'
import { formatNumber, parseInputNumber } from '@/lib/format'

/**
 * Campo numerico con virgola decimale italiana. Non arrotonda: mantiene il
 * testo inserito e propaga il numero (o null se vuoto/non valido).
 */
export function NumberField({
  id,
  label,
  value,
  onChange,
  hint,
  allowNegative = false,
  testId,
}: {
  id: string
  label: string
  value: number | null
  onChange: (value: number | null) => void
  hint?: string
  allowNegative?: boolean
  testId?: string
}) {
  const [text, setText] = useState(value === null ? '' : formatNumber(value))
  const [touched, setTouched] = useState(false)

  useEffect(() => {
    const parsed = parseInputNumber(text)
    if (parsed === null && value === null) return
    if (parsed !== value) setText(value === null ? '' : formatNumber(value))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])

  const invalid = (() => {
    if (!touched) return false
    const parsed = parseInputNumber(text)
    if (parsed === null) return text.trim() !== ''
    return !allowNegative && parsed < 0
  })()

  const errorMessage = (() => {
    if (!touched) return null
    const parsed = parseInputNumber(text)
    if (parsed === null) return text.trim() !== '' ? 'Valore non valido' : null
    if (!allowNegative && parsed < 0) return 'Il valore deve essere non negativo'
    return null
  })()

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        inputMode="decimal"
        value={text}
        aria-invalid={invalid || undefined}
        onChange={(e) => {
          setTouched(true)
          setText(e.target.value)
          const parsed = parseInputNumber(e.target.value)
          if (parsed === null) {
            onChange(null)
          } else if (allowNegative || parsed >= 0) {
            onChange(parsed)
          }
        }}
        data-testid={testId}
      />
      {hint && !errorMessage ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      <FieldError>{errorMessage}</FieldError>
    </div>
  )
}
