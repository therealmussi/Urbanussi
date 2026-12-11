import { z } from 'zod'
import type {
  AnalysisSnapshot,
  FormulaId,
  Incompatibility,
  LimitCategory,
  Project,
  QuantityUnit,
  Scenario,
} from './types'

/** Accetta "1234,56" e "1234.56"; restituisce il numero o null se vuoto. */
export function parseDecimal(input: string): number | null {
  const trimmed = input.trim().replace(/\s/g, '')
  if (trimmed === '') return null
  const normalized = trimmed.replace(',', '.')
  if (!/^-?\d+(\.\d+)?$/.test(normalized)) return null
  const value = Number(normalized)
  return Number.isFinite(value) ? value : null
}

const nullableNonNegative = z
  .union([z.number(), z.null()])
  .refine((v) => v === null || (Number.isFinite(v) && v >= 0), {
    message: 'Il valore deve essere un numero non negativo',
  })

const nullablePercent = z
  .union([z.number(), z.null()])
  .refine((v) => v === null || (Number.isFinite(v) && v >= 0 && v <= 100), {
    message: 'La percentuale deve essere compresa tra 0 e 100',
  })

export const lotDataSchema = z.object({
  nome: z.string().min(1, 'Il nome del lotto è obbligatorio'),
  comune: z.string(),
  provincia: z.string(),
  indirizzo: z.string(),
  foglioParticella: z.string(),
  zona: z.string(),
  note: z.string(),
  superficieFondiaria: nullableNonNegative,
  superficieTerritoriale: nullableNonNegative,
})

export const parameterDefinitionSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  unit: z.enum(['m2', 'm3', 'm']),
  formulaId: z.enum([
    'sl_max',
    'volume_max',
    'superficie_coperta_max',
    'superficie_permeabile_min',
  ]),
  coefficient: nullablePercent,
  coefficientIsPercent: z.boolean(),
  base: z.enum(['fondiaria', 'territoriale']),
  direction: z.enum(['max', 'min']),
  category: z.enum([
    'superficie',
    'volume',
    'geometrico',
    'dimensionale',
    'funzionale',
  ]),
  normSource: z.string(),
  article: z.string(),
  notes: z.string(),
  sourceVerification: z.enum(['da_verificare', 'verificata', 'non_verificabile']),
  origin: z.enum(['inserito', 'importato', 'derivato']),
  active: z.boolean(),
})

export const projectValuesSchema = z.object({
  slProgetto: nullableNonNegative,
  volumeProgetto: nullableNonNegative,
  superficieCopertaProgetto: nullableNonNegative,
  superficiePermeabileProgetto: nullableNonNegative,
})

export const scenarioSchema = z.object({
  id: z.string().min(1),
  projectId: z.string().min(1),
  name: z.string().min(1),
  createdAt: z.string(),
  lot: lotDataSchema,
  parameters: z.array(parameterDefinitionSchema),
  projectValues: projectValuesSchema,
}) satisfies z.ZodType<Scenario>

export const projectSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1, 'Il nome del progetto è obbligatorio'),
  description: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  archived: z.boolean(),
  scenarios: z.array(scenarioSchema).min(1, 'Ogni progetto ha almeno uno scenario'),
}) satisfies z.ZodType<Project>

export const analysisSnapshotSchema = z.object({
  id: z.string().min(1),
  projectId: z.string().min(1),
  scenarioId: z.string().min(1),
  name: z.string().min(1),
  createdAt: z.string(),
  engineVersion: z.string().min(1),
  parametersVersion: z.string(),
  inputs: z.object({
    lot: lotDataSchema,
    parameters: z.array(parameterDefinitionSchema),
    projectValues: projectValuesSchema,
  }),
  results: z.object({
    engineVersion: z.string(),
    checks: z.array(
      z.object({
        parameterId: z.string(),
        parameterName: z.string(),
        formulaId: z.enum(['sl_max', 'volume_max', 'superficie_coperta_max', 'superficie_permeabile_min']) satisfies z.ZodType<FormulaId>,
        category: z.enum([
          'superficie',
          'volume',
          'geometrico',
          'dimensionale',
          'funzionale',
        ]) satisfies z.ZodType<LimitCategory>,
        direction: z.enum(['max', 'min']),
        unit: z.enum(['m2', 'm3', 'm']),
        status: z.enum([
          'conforme',
          'da_verificare',
          'non_conforme',
          'non_applicabile',
          'non_calcolabile',
        ]),
        limit: z.union([z.number(), z.null()]),
        limitFormulaText: z.union([z.string(), z.null()]),
        missingData: z.array(z.string()),
        invalidData: z.array(z.string()),
        projectValue: z.union([z.number(), z.null()]),
        margin: z.union([z.number(), z.null()]),
        utilizationPercent: z.union([z.number(), z.null()]),
        exceeded: z.boolean(),
      }),
    ),
    incompatibilities: z.array(
      z.object({
        code: z.enum([
          'copertura_permeabilita_oltre_100',
          'coperte_permeabili_oltre_fondiaria',
        ]) satisfies z.ZodType<Incompatibility['code']>,
        message: z.string(),
      }),
    ),
    limitingByCategory: z.array(
      z.object({
        category: z.string() as unknown as z.ZodType<LimitCategory>,
        unit: z.enum(['m2', 'm3', 'm']) satisfies z.ZodType<QuantityUnit>,
        direction: z.enum(['max', 'min']),
        parameterId: z.union([z.string(), z.null()]),
        isComparison: z.boolean(),
        utilizationPercent: z.union([z.number(), z.null()]),
      }),
    ),
  }),
}) satisfies z.ZodType<AnalysisSnapshot>

export type ProjectInput = z.infer<typeof projectSchema>
export type ScenarioInput = z.infer<typeof scenarioSchema>
export type LotDataInput = z.infer<typeof lotDataSchema>
export type ParameterDefinitionInput = z.infer<typeof parameterDefinitionSchema>
export type ProjectValuesInput = z.infer<typeof projectValuesSchema>
