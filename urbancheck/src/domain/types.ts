export const ENGINE_VERSION = '1.0.0'

export type ConstraintDirection = 'max' | 'min'

export type LimitCategory =
  | 'superficie'
  | 'volume'
  | 'geometrico'
  | 'dimensionale'
  | 'funzionale'

export type QuantityUnit = 'm2' | 'm3' | 'm'

export type FormulaId =
  | 'sl_max'
  | 'volume_max'
  | 'superficie_coperta_max'
  | 'superficie_permeabile_min'

export type OriginKind = 'inserito' | 'importato' | 'derivato'

export type SourceVerification = 'da_verificare' | 'verificata' | 'non_verificabile'

/** Grandezza di base a cui il coefficiente si applica. */
export type CoefficientBase = 'fondiaria' | 'territoriale'

export interface ParameterDefinition {
  id: string
  name: string
  unit: QuantityUnit
  formulaId: FormulaId
  /** Coefficiente della formula (indice, rapporto, percentuale 0-100). */
  coefficient: number | null
  /** Percentuale del coefficiente espresso in % (0-100) invece che in frazione. */
  coefficientIsPercent: boolean
  /** Grandezza di base per il calcolo del limite (solo per le formule che la prevedono). */
  base: CoefficientBase
  direction: ConstraintDirection
  category: LimitCategory
  normSource: string
  article: string
  notes: string
  sourceVerification: SourceVerification
  origin: OriginKind
  active: boolean
}

export interface LotData {
  nome: string
  comune: string
  provincia: string
  indirizzo: string
  foglioParticella: string
  zona: string
  note: string
  superficieFondiaria: number | null
  superficieTerritoriale: number | null
}

export interface ProjectValues {
  slProgetto: number | null
  volumeProgetto: number | null
  superficieCopertaProgetto: number | null
  superficiePermeabileProgetto: number | null
}

export interface Scenario {
  id: string
  projectId: string
  name: string
  createdAt: string
  lot: LotData
  parameters: ParameterDefinition[]
  projectValues: ProjectValues
}

export interface Project {
  id: string
  name: string
  description: string
  createdAt: string
  updatedAt: string
  archived: boolean
  scenarios: Scenario[]
}

export type CheckStatus =
  | 'conforme'
  | 'da_verificare'
  | 'non_conforme'
  | 'non_applicabile'
  | 'non_calcolabile'

export interface ParameterCheck {
  parameterId: string
  parameterName: string
  formulaId: FormulaId
  category: LimitCategory
  direction: ConstraintDirection
  unit: QuantityUnit
  status: CheckStatus
  /** Valore del limite calcolato; null se non calcolabile o non applicabile. */
  limit: number | null
  /** Descrizione testuale della formula applicata ai dati, es. "1.200 × 0,80". */
  limitFormulaText: string | null
  /** Nomi dei dati di base mancanti che impediscono il calcolo. */
  missingData: string[]
  /** Nomi dei dati presenti ma non validi (es. negativi). */
  invalidData: string[]
  projectValue: number | null
  /** margine = limite − valore di progetto (max) oppure valore di progetto − limite (min). */
  margin: number | null
  /** valore di progetto / limite × 100. */
  utilizationPercent: number | null
  exceeded: boolean
}

export interface Incompatibility {
  code: 'copertura_permeabilita_oltre_100' | 'coperte_permeabili_oltre_fondiaria'
  message: string
}

export interface CategoryLimiting {
  category: LimitCategory
  unit: QuantityUnit
  direction: ConstraintDirection
  /** id del parametro limitante; null se nessun vincolo calcolabile nella categoria. */
  parameterId: string | null
  /** true se il limitante è stato determinato confrontando più vincoli omogenei. */
  isComparison: boolean
  utilizationPercent: number | null
}

export interface ScenarioResult {
  engineVersion: string
  checks: ParameterCheck[]
  incompatibilities: Incompatibility[]
  limitingByCategory: CategoryLimiting[]
}

export interface AnalysisSnapshot {
  id: string
  projectId: string
  scenarioId: string
  name: string
  createdAt: string
  engineVersion: string
  parametersVersion: string
  inputs: {
    lot: LotData
    parameters: ParameterDefinition[]
    projectValues: ProjectValues
  }
  results: ScenarioResult
}
