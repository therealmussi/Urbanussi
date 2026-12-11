import type {
  CoefficientBase,
  FormulaId,
  QuantityUnit,
} from '../domain/types'

export interface FormulaDescriptor {
  id: FormulaId
  /** Etichetta della formula usata in UI e nel report PDF. */
  label: string
  /** Espressione simbolica, es. "SL max = Sf × If". */
  expression: string
  /** Descrizione del dato di base richiesto, in funzione della base scelta. */
  requiredBase: CoefficientBase
  unit: QuantityUnit
  compute: (baseArea: number, coefficient: number) => number
}

/**
 * Catalogo delle formule del motore. Le formule sono centralizzate e versionate:
 * ogni modifica alla semantica richiede l'incremento di ENGINE_VERSION.
 */
export const FORMULAS: Record<FormulaId, FormulaDescriptor> = {
  sl_max: {
    id: 'sl_max',
    label: 'Superficie lorda massima',
    expression: 'SL max = superficie × indice',
    requiredBase: 'fondiaria',
    unit: 'm2',
    compute: (baseArea, coefficient) => baseArea * coefficient,
  },
  volume_max: {
    id: 'volume_max',
    label: 'Volume massimo',
    expression: 'Volume max = superficie × indice volumetrico',
    requiredBase: 'fondiaria',
    unit: 'm3',
    compute: (baseArea, coefficient) => baseArea * coefficient,
  },
  superficie_coperta_max: {
    id: 'superficie_coperta_max',
    label: 'Superficie coperta massima',
    expression: 'Sc max = superficie fondiaria × rapporto di copertura',
    requiredBase: 'fondiaria',
    unit: 'm2',
    compute: (baseArea, coefficient) => baseArea * coefficient,
  },
  superficie_permeabile_min: {
    id: 'superficie_permeabile_min',
    label: 'Superficie permeabile minima',
    expression: 'Sp min = superficie fondiaria × percentuale di permeabilità',
    requiredBase: 'fondiaria',
    unit: 'm2',
    compute: (baseArea, coefficient) => baseArea * coefficient,
  },
}

/**
 * Nome della grandezza di base richiesta da una formula, in funzione della base
 * (fondiaria o territoriale) configurata sul parametro.
 */
export function baseAreaName(formulaId: FormulaId, base: CoefficientBase): string {
  if (base === 'territoriale') return 'Superficie territoriale'
  if (formulaId === 'superficie_coperta_max' || formulaId === 'superficie_permeabile_min') {
    return 'Superficie fondiaria'
  }
  return 'Superficie fondiaria'
}

/** Nome del coefficiente richiesto da una formula, per segnalare il dato mancante. */
export function coefficientName(formulaId: FormulaId): string {
  switch (formulaId) {
    case 'sl_max':
      return 'Indice (fondiario o territoriale)'
    case 'volume_max':
      return 'Indice volumetrico'
    case 'superficie_coperta_max':
      return 'Rapporto di copertura'
    case 'superficie_permeabile_min':
      return 'Percentuale di permeabilità'
  }
}

/**
 * Converte il coefficiente in frazione se è espresso in percentuale (0-100).
 * Il motore lavora sempre in frazione: copertura 30 -> 0,30.
 */
export function normalizeCoefficient(
  coefficient: number,
  isPercent: boolean,
): number {
  return isPercent ? coefficient / 100 : coefficient
}
