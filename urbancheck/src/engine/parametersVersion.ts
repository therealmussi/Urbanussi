import type { ParameterDefinition } from '../domain/types'

/**
 * Versione del set di parametri: hash deterministico (FNV-1a) del contenuto
 * delle definizioni. Cambia a ogni modifica di nomi, coefficienti, fonti o
 * stato di attivazione, così ogni analisi salvata è riconducibile al set di
 * parametri che l'ha prodotta.
 */
export function computeParametersVersion(
  parameters: ParameterDefinition[],
): string {
  const stable = JSON.stringify(
    parameters.map((p) => [
      p.id,
      p.name,
      p.unit,
      p.formulaId,
      p.coefficient,
      p.coefficientIsPercent,
      p.base,
      p.direction,
      p.category,
      p.normSource,
      p.article,
      p.notes,
      p.sourceVerification,
      p.origin,
      p.active,
    ]),
  )

  let hash = 0x811c9dc5
  for (let i = 0; i < stable.length; i++) {
    hash ^= stable.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return (hash >>> 0).toString(16).padStart(8, '0')
}
