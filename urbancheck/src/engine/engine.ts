import type {
  CategoryLimiting,
  CheckStatus,
  CoefficientBase,
  FormulaId,
  Incompatibility,
  LimitCategory,
  ParameterCheck,
  QuantityUnit,
  ScenarioResult,
} from '../domain/types'
import { ENGINE_VERSION } from '../domain/types'
import {
  FORMULAS,
  baseAreaName,
  coefficientName,
  normalizeCoefficient,
} from './formulas'

export interface EngineAreas {
  superficieFondiaria: number | null
  superficieTerritoriale: number | null
}

export interface EngineProjectValues {
  slProgetto: number | null
  volumeProgetto: number | null
  superficieCopertaProgetto: number | null
  superficiePermeabileProgetto: number | null
}

export interface EngineParameter {
  id: string
  name: string
  unit: QuantityUnit
  formulaId: FormulaId
  coefficient: number | null
  coefficientIsPercent: boolean
  base: CoefficientBase
  direction: 'max' | 'min'
  category: LimitCategory
  active: boolean
}

export interface EngineInput {
  areas: EngineAreas
  parameters: EngineParameter[]
  projectValues: EngineProjectValues
}

const CATEGORY_ORDER: LimitCategory[] = [
  'superficie',
  'volume',
  'geometrico',
  'dimensionale',
  'funzionale',
]

interface DataRef {
  present: boolean
  valid: boolean
  value: number
}

function evaluateData(value: number | null): DataRef {
  if (value === null) return { present: false, valid: false, value: 0 }
  if (!Number.isFinite(value) || value < 0) {
    return { present: true, valid: false, value }
  }
  return { present: true, valid: true, value }
}

function formatFormulaNumber(value: number): string {
  if (Number.isInteger(value)) return value.toLocaleString('it-IT')
  return value.toLocaleString('it-IT', { maximumFractionDigits: 6 })
}

function computeLimit(
  parameter: EngineParameter,
  areas: EngineAreas,
): { limit: number | null; formulaText: string | null; missing: string[]; invalid: string[] } {
  const formula = FORMULAS[parameter.formulaId]
  const baseKey: keyof EngineAreas =
    parameter.formulaId === 'sl_max' || parameter.formulaId === 'volume_max'
      ? parameter.base === 'territoriale'
        ? 'superficieTerritoriale'
        : 'superficieFondiaria'
      : 'superficieFondiaria'

  const base = evaluateData(areas[baseKey])
  const missing: string[] = []
  const invalid: string[] = []

  if (!base.present) missing.push(baseAreaName(parameter.formulaId, parameter.base))
  else if (!base.valid) invalid.push(baseAreaName(parameter.formulaId, parameter.base))

  if (parameter.coefficient === null) {
    missing.push(coefficientName(parameter.formulaId))
  } else if (!Number.isFinite(parameter.coefficient) || parameter.coefficient < 0) {
    invalid.push(coefficientName(parameter.formulaId))
  }

  if (missing.length > 0 || invalid.length > 0) {
    return { limit: null, formulaText: null, missing, invalid }
  }

  const coefficient = normalizeCoefficient(
    parameter.coefficient as number,
    parameter.coefficientIsPercent,
  )
  const limit = formula.compute(base.value, coefficient)
  const formulaText = `${formatFormulaNumber(base.value)} × ${formatFormulaNumber(coefficient)}`
  return { limit, formulaText, missing: [], invalid: [] }
}

function projectValueFor(
  parameter: EngineParameter,
  projectValues: EngineProjectValues,
): number | null {
  switch (parameter.formulaId) {
    case 'sl_max':
      return projectValues.slProgetto
    case 'volume_max':
      return projectValues.volumeProgetto
    case 'superficie_coperta_max':
      return projectValues.superficieCopertaProgetto
    case 'superficie_permeabile_min':
      return projectValues.superficiePermeabileProgetto
  }
}

export function computeParameterCheck(
  parameter: EngineParameter,
  areas: EngineAreas,
  projectValues: EngineProjectValues,
): ParameterCheck {
  const baseCheck: ParameterCheck = {
    parameterId: parameter.id,
    parameterName: parameter.name,
    formulaId: parameter.formulaId,
    category: parameter.category,
    direction: parameter.direction,
    unit: parameter.unit,
    status: 'non_applicabile',
    limit: null,
    limitFormulaText: null,
    missingData: [],
    invalidData: [],
    projectValue: null,
    margin: null,
    utilizationPercent: null,
    exceeded: false,
  }

  if (!parameter.active) return baseCheck

  const { limit, formulaText, missing, invalid } = computeLimit(parameter, areas)

  if (limit === null) {
    return {
      ...baseCheck,
      status: 'non_calcolabile',
      missingData: missing,
      invalidData: invalid,
    }
  }

  const projectValue = projectValueFor(parameter, projectValues)

  if (projectValue === null) {
    return {
      ...baseCheck,
      status: 'da_verificare',
      limit,
      limitFormulaText: formulaText,
      missingData: missing,
      invalidData: invalid,
    }
  }

  if (!Number.isFinite(projectValue) || projectValue < 0) {
    return {
      ...baseCheck,
      status: 'non_calcolabile',
      limit,
      limitFormulaText: formulaText,
      missingData: missing,
      invalidData: ['Valore di progetto'],
    }
  }

  const margin =
    parameter.direction === 'max' ? limit - projectValue : projectValue - limit
  const utilizationPercent =
    limit === 0 ? null : (projectValue / limit) * 100
  const status: CheckStatus = margin >= 0 ? 'conforme' : 'non_conforme'

  return {
    ...baseCheck,
    status,
    limit,
    limitFormulaText: formulaText,
    projectValue,
    margin,
    utilizationPercent,
    exceeded: margin < 0,
  }
}

function detectIncompatibilities(
  parameters: EngineParameter[],
  areas: EngineAreas,
  projectValues: EngineProjectValues,
): Incompatibility[] {
  const result: Incompatibility[] = []
  const copertura = parameters.find(
    (p) => p.formulaId === 'superficie_coperta_max' && p.active,
  )
  const permeabilita = parameters.find(
    (p) => p.formulaId === 'superficie_permeabile_min' && p.active,
  )

  if (
    copertura &&
    permeabilita &&
    copertura.coefficient !== null &&
    permeabilita.coefficient !== null &&
    copertura.coefficient >= 0 &&
    permeabilita.coefficient >= 0
  ) {
    const coperturaPct = normalizeCoefficient(
      copertura.coefficient,
      copertura.coefficientIsPercent,
    ) * 100
    const permeabilitaPct = normalizeCoefficient(
      permeabilita.coefficient,
      permeabilita.coefficientIsPercent,
    ) * 100
    if (coperturaPct + permeabilitaPct > 100) {
      result.push({
        code: 'copertura_permeabilita_oltre_100',
        message:
          `Rapporto di copertura (${formatFormulaNumber(coperturaPct)}%) + percentuale di permeabilità ` +
          `(${formatFormulaNumber(permeabilitaPct)}%) = ${formatFormulaNumber(coperturaPct + permeabilitaPct)}%, ` +
          'oltre il 100% della superficie fondiaria: le due dotazioni non possono coesistere se calcolate ' +
          'sulla stessa superficie. La verifica dipende dalle definizioni locali (base di calcolo ed eventuali ' +
          'sovrapposizioni ammesse dalle NTA comunali).',
      })
    }
  }

  const sf = evaluateData(areas.superficieFondiaria)
  const sc = projectValues.superficieCopertaProgetto
  const sp = projectValues.superficiePermeabileProgetto
  if (
    sf.valid &&
    sc !== null &&
    sp !== null &&
    Number.isFinite(sc) &&
    Number.isFinite(sp) &&
    sc >= 0 &&
    sp >= 0 &&
    sc + sp > sf.value
  ) {
    result.push({
      code: 'coperte_permeabili_oltre_fondiaria',
      message:
        `Superficie coperta di progetto (${formatFormulaNumber(sc)} m²) + superficie permeabile di progetto ` +
        `(${formatFormulaNumber(sp)} m²) = ${formatFormulaNumber(sc + sp)} m², oltre la superficie fondiaria ` +
        `(${formatFormulaNumber(sf.value)} m²). Le due superfici non possono complessivamente superare il lotto: ` +
        'la verifica dipende dalle definizioni locali.',
    })
  }

  return result
}

function computeLimitingByCategory(checks: ParameterCheck[]): CategoryLimiting[] {
  const result: CategoryLimiting[] = []

  for (const category of CATEGORY_ORDER) {
    const categoryChecks = checks.filter(
      (c) => c.category === category && c.status !== 'non_applicabile',
    )
    if (categoryChecks.length === 0) continue

    const computable = categoryChecks.filter((c) => c.limit !== null)
    if (computable.length === 0) {
      result.push({
        category,
        unit: categoryChecks[0].unit,
        direction: categoryChecks[0].direction,
        parameterId: null,
        isComparison: false,
        utilizationPercent: null,
      })
      continue
    }

    const first = computable[0]
    const group = computable.filter(
      (c) => c.unit === first.unit && c.direction === first.direction,
    )
    const limiting = group.reduce((best, current) => {
      const bestUtil = best.utilizationPercent ?? -Infinity
      const curUtil = current.utilizationPercent ?? -Infinity
      return curUtil > bestUtil ? current : best
    }, group[0])

    result.push({
      category,
      unit: limiting.unit,
      direction: limiting.direction,
      parameterId: limiting.parameterId,
      isComparison: group.length > 1,
      utilizationPercent: limiting.utilizationPercent,
    })
  }

  return result
}

/**
 * Calcola i risultati di verifica per uno scenario.
 * Nessun arrotondamento: i valori restituiti sono esatti; l'arrotondamento
 * avviene solo in visualizzazione.
 */
export function computeScenario(input: EngineInput): ScenarioResult {
  const checks = input.parameters.map((parameter) =>
    computeParameterCheck(parameter, input.areas, input.projectValues),
  )
  const incompatibilities = detectIncompatibilities(
    input.parameters,
    input.areas,
    input.projectValues,
  )
  const limitingByCategory = computeLimitingByCategory(checks)

  return {
    engineVersion: ENGINE_VERSION,
    checks,
    incompatibilities,
    limitingByCategory,
  }
}
