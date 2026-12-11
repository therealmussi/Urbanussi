import { describe, expect, it } from 'vitest'
import type { ParameterDefinition } from '../domain/types'
import {
  FORMULAS,
  baseAreaName,
  coefficientName,
  normalizeCoefficient,
} from './formulas'
import { computeParametersVersion } from './parametersVersion'
import {
  computeParameterCheck,
  computeScenario,
  type EngineAreas,
  type EngineInput,
  type EngineProjectValues,
} from './engine'

function param(overrides: Partial<ParameterDefinition> = {}): ParameterDefinition {
  return {
    id: 'p1',
    name: 'SL max fondiaria',
    unit: 'm2',
    formulaId: 'sl_max',
    coefficient: 0.8,
    coefficientIsPercent: false,
    base: 'fondiaria',
    direction: 'max',
    category: 'superficie',
    normSource: '',
    article: '',
    notes: '',
    sourceVerification: 'da_verificare',
    origin: 'inserito',
    active: true,
    ...overrides,
  }
}

const areas: EngineAreas = { superficieFondiaria: 1200, superficieTerritoriale: 2400 }

const projectValues: EngineProjectValues = {
  slProgetto: null,
  volumeProgetto: null,
  superficieCopertaProgetto: null,
  superficiePermeabileProgetto: null,
}

function input(overrides: Partial<EngineInput> = {}): EngineInput {
  return {
    areas,
    parameters: [param()],
    projectValues,
    ...overrides,
  }
}

describe('Formule del motore', () => {
  it('SL max = superficie fondiaria × indice fondiario (criterio di accettazione)', () => {
    expect(FORMULAS.sl_max.compute(1200, 0.8)).toBeCloseTo(960, 10)
  })

  it('SL max = superficie territoriale × indice territoriale', () => {
    expect(FORMULAS.sl_max.compute(2400, 0.5)).toBeCloseTo(1200, 10)
  })

  it('Volume max = superficie × indice volumetrico', () => {
    expect(FORMULAS.volume_max.compute(1200, 2.5)).toBeCloseTo(3000, 10)
  })

  it('Superficie coperta max = superficie fondiaria × rapporto di copertura (criterio di accettazione)', () => {
    expect(FORMULAS.superficie_coperta_max.compute(1200, 0.3)).toBeCloseTo(360, 10)
  })

  it('Superficie permeabile min = superficie fondiaria × percentuale di permeabilità', () => {
    expect(FORMULAS.superficie_permeabile_min.compute(1200, 0.3)).toBeCloseTo(360, 10)
  })

  it('Zero esplicito: coefficiente zero produce limite zero (non è un dato mancante)', () => {
    expect(FORMULAS.sl_max.compute(1200, 0)).toBe(0)
  })

  it('Decimali: nessuna perdita di precisione intermedia', () => {
    expect(FORMULAS.sl_max.compute(1234.56, 0.123)).toBeCloseTo(151.85088, 10)
  })

  it('normalizeCoefficient converte le percentuali in frazione', () => {
    expect(normalizeCoefficient(30, true)).toBeCloseTo(0.3, 12)
    expect(normalizeCoefficient(0.3, false)).toBeCloseTo(0.3, 12)
    expect(normalizeCoefficient(0, true)).toBe(0)
  })

  it('normalizeCoefficient con zero esplicito in percentuale', () => {
    expect(normalizeCoefficient(0, true)).toBe(0)
  })

  it('Nomi dei dati richiesti per il segnalamento del mancante', () => {
    expect(baseAreaName('sl_max', 'territoriale')).toBe('Superficie territoriale')
    expect(baseAreaName('superficie_coperta_max', 'fondiaria')).toBe(
      'Superficie fondiaria',
    )
    expect(coefficientName('superficie_permeabile_min')).toBe(
      'Percentuale di permeabilità',
    )
  })
})

describe('Verifica singolo parametro', () => {
  it('calcola il limite senza valore di progetto: stato "da verificare"', () => {
    const check = computeParameterCheck(param(), areas, projectValues)
    expect(check.status).toBe('da_verificare')
    expect(check.limit).toBeCloseTo(960, 10)
    expect(check.margin).toBeNull()
    expect(check.utilizationPercent).toBeNull()
  })

  it('valore di progetto conforme: margine e percentuale di utilizzo', () => {
    const check = computeParameterCheck(
      param(),
      areas,
      { ...projectValues, slProgetto: 800 },
    )
    expect(check.status).toBe('conforme')
    expect(check.limit).toBeCloseTo(960, 10)
    expect(check.margin).toBeCloseTo(160, 10)
    expect(check.utilizationPercent).toBeCloseTo((800 / 960) * 100, 6)
    expect(check.exceeded).toBe(false)
  })

  it('valore di progetto non conforme: superamento segnalato', () => {
    const check = computeParameterCheck(
      param(),
      areas,
      { ...projectValues, slProgetto: 1000 },
    )
    expect(check.status).toBe('non_conforme')
    expect(check.margin).toBeCloseTo(-40, 10)
    expect(check.exceeded).toBe(true)
  })

  it('vincolo minimo: conforme quando il valore di progetto raggiunge il limite', () => {
    const check = computeParameterCheck(
      param({ formulaId: 'superficie_permeabile_min', direction: 'min', coefficient: 30, coefficientIsPercent: true }),
      areas,
      { ...projectValues, superficiePermeabileProgetto: 360 },
    )
    expect(check.status).toBe('conforme')
    expect(check.limit).toBeCloseTo(360, 10)
    expect(check.margin).toBeCloseTo(0, 10)
  })

  it('vincolo minimo: non conforme sotto il limite', () => {
    const check = computeParameterCheck(
      param({ formulaId: 'superficie_permeabile_min', direction: 'min', coefficient: 30, coefficientIsPercent: true }),
      areas,
      { ...projectValues, superficiePermeabileProgetto: 300 },
    )
    expect(check.status).toBe('non_conforme')
    expect(check.margin).toBeCloseTo(-60, 10)
  })

  it('parametro disattivato: "non applicabile", nessun limite calcolato', () => {
    const check = computeParameterCheck(param({ active: false }), areas, projectValues)
    expect(check.status).toBe('non_applicabile')
    expect(check.limit).toBeNull()
    expect(check.limitFormulaText).toBeNull()
  })

  it('dato mancante non è zero: "non calcolabile" con indicazione del dato mancante', () => {
    const check = computeParameterCheck(
      param(),
      { superficieFondiaria: null, superficieTerritoriale: 2400 },
      projectValues,
    )
    expect(check.status).toBe('non_calcolabile')
    expect(check.limit).toBeNull()
    expect(check.missingData).toContain('Superficie fondiaria')
    expect(check.missingData).not.toContain('Indice (fondiario o territoriale)')
  })

  it('coefficiente mancante: "non calcolabile" con indicazione del coefficiente', () => {
    const check = computeParameterCheck(param({ coefficient: null }), areas, projectValues)
    expect(check.status).toBe('non_calcolabile')
    expect(check.missingData).toContain('Indice (fondiario o territoriale)')
    expect(check.limit).toBeNull()
  })

  it('superficie territoriale mancante per il limite territoriale: indica la base corretta', () => {
    const check = computeParameterCheck(
      param({ base: 'territoriale' }),
      { superficieFondiaria: 1200, superficieTerritoriale: null },
      projectValues,
    )
    expect(check.status).toBe('non_calcolabile')
    expect(check.missingData).toContain('Superficie territoriale')
  })

  it('zero esplicito della superficie: limite zero, non "non calcolabile"', () => {
    const check = computeParameterCheck(
      param(),
      { superficieFondiaria: 0, superficieTerritoriale: null },
      projectValues,
    )
    expect(check.status).toBe('da_verificare')
    expect(check.limit).toBe(0)
  })

  it('zero esplicito del coefficiente: limite zero', () => {
    const check = computeParameterCheck(param({ coefficient: 0 }), areas, projectValues)
    expect(check.status).toBe('da_verificare')
    expect(check.limit).toBe(0)
  })

  it('superficie negativa: dato non valido, verifica non calcolabile', () => {
    const check = computeParameterCheck(
      param(),
      { superficieFondiaria: -1200, superficieTerritoriale: null },
      projectValues,
    )
    expect(check.status).toBe('non_calcolabile')
    expect(check.invalidData).toContain('Superficie fondiaria')
    expect(check.limit).toBeNull()
  })

  it('coefficiente negativo: dato non valido', () => {
    const check = computeParameterCheck(param({ coefficient: -0.5 }), areas, projectValues)
    expect(check.status).toBe('non_calcolabile')
    expect(check.invalidData).toContain('Indice (fondiario o territoriale)')
  })

  it('valore di progetto negativo: dato non valido, anche con limite calcolabile', () => {
    const check = computeParameterCheck(
      param(),
      areas,
      { ...projectValues, slProgetto: -100 },
    )
    expect(check.status).toBe('non_calcolabile')
    expect(check.invalidData).toContain('Valore di progetto')
    expect(check.limit).toBeCloseTo(960, 10)
  })

  it('decimali italiani: il testo formula usa la virgola decimale', () => {
    const check = computeParameterCheck(
      param({ coefficient: 0.123 }),
      { superficieFondiaria: 1234.5, superficieTerritoriale: null },
      projectValues,
    )
    expect(check.limit).toBeCloseTo(151.8435, 8)
    expect(check.limitFormulaText).toContain(',')
    expect(check.limitFormulaText).not.toContain('.')
  })

  it('limite zero con valore di progetto positivo: non conforme senza percentuale di utilizzo', () => {
    const check = computeParameterCheck(
      param({ coefficient: 0 }),
      areas,
      { ...projectValues, slProgetto: 10 },
    )
    expect(check.status).toBe('non_conforme')
    expect(check.exceeded).toBe(true)
    expect(check.utilizationPercent).toBeNull()
  })

  it('limite zero con valore di progetto zero: conforme', () => {
    const check = computeParameterCheck(
      param({ coefficient: 0 }),
      areas,
      { ...projectValues, slProgetto: 0 },
    )
    expect(check.status).toBe('conforme')
    expect(check.margin).toBe(0)
  })
})

describe('Scenario completo', () => {
  it('criterio di accettazione: 1.200 m², indice 0,80 → SL max 960 m²; copertura 30% → Sc max 360 m²', () => {
    const result = computeScenario({
      areas: { superficieFondiaria: 1200, superficieTerritoriale: null },
      parameters: [
        param(),
        param({
          id: 'p2',
          name: 'Superficie coperta max',
          formulaId: 'superficie_coperta_max',
          coefficient: 30,
          coefficientIsPercent: true,
          category: 'geometrico',
        }),
      ],
      projectValues,
    })

    const sl = result.checks.find((c) => c.parameterId === 'p1')
    const sc = result.checks.find((c) => c.parameterId === 'p2')
    expect(sl?.limit).toBeCloseTo(960, 10)
    expect(sc?.limit).toBeCloseTo(360, 10)
  })

  it('volume max fondiario e territoriale usano la base configurata', () => {
    const result = computeScenario({
      areas,
      parameters: [
        param({ id: 'vf', formulaId: 'volume_max', unit: 'm3', category: 'volume', coefficient: 2 }),
        param({ id: 'vt', formulaId: 'volume_max', unit: 'm3', category: 'volume', coefficient: 1.5, base: 'territoriale' }),
      ],
      projectValues,
    })
    const vf = result.checks.find((c) => c.parameterId === 'vf')
    const vt = result.checks.find((c) => c.parameterId === 'vt')
    expect(vf?.limit).toBeCloseTo(2400, 10)
    expect(vt?.limit).toBeCloseTo(3600, 10)
  })

  it('parametro limitante SL: solo tra vincoli omogenei, confronto dichiarato', () => {
    const result = computeScenario({
      areas,
      parameters: [
        param({ id: 'slf', coefficient: 0.8 }),
        param({ id: 'slt', base: 'territoriale', coefficient: 0.3 }),
        param({ id: 'vol', formulaId: 'volume_max', unit: 'm3', category: 'volume', coefficient: 2 }),
      ],
      projectValues: { ...projectValues, slProgetto: 900, volumeProgetto: 1000 },
    })

    const slLimiting = result.limitingByCategory.find((l) => l.category === 'superficie')
    expect(slLimiting).toBeDefined()
    expect(slLimiting?.isComparison).toBe(true)
    expect(slLimiting?.parameterId).toBe('slt')
    expect(slLimiting?.utilizationPercent).toBeCloseTo((900 / 720) * 100, 6)

    const volLimiting = result.limitingByCategory.find((l) => l.category === 'volume')
    expect(volLimiting?.isComparison).toBe(false)
    expect(volLimiting?.parameterId).toBe('vol')
  })

  it('un solo vincolo in categoria: dichiarato senza confronto', () => {
    const result = computeScenario({
      areas,
      parameters: [param({ id: 'slf', coefficient: 0.8 })],
      projectValues: { ...projectValues, slProgetto: 400 },
    })
    const limiting = result.limitingByCategory.find((l) => l.category === 'superficie')
    expect(limiting?.isComparison).toBe(false)
    expect(limiting?.parameterId).toBe('slf')
  })

  it('il parametro disattivato non partecipa al limitante né alle verifiche', () => {
    const result = computeScenario({
      areas,
      parameters: [param({ id: 'slf', coefficient: 0.8, active: false })],
      projectValues: { ...projectValues, slProgetto: 400 },
    })
    expect(result.checks[0].status).toBe('non_applicabile')
    const limiting = result.limitingByCategory.find((l) => l.category === 'superficie')
    expect(limiting).toBeUndefined()
  })

  it('nessun vincolo calcolabile in categoria attiva: limitante senza parametro', () => {
    const result = computeScenario({
      areas: { superficieFondiaria: null, superficieTerritoriale: null },
      parameters: [param({ id: 'slf', coefficient: 0.8 })],
      projectValues,
    })
    const limiting = result.limitingByCategory.find((l) => l.category === 'superficie')
    expect(limiting).toBeDefined()
    expect(limiting?.parameterId).toBeNull()
  })

  it('incompatibilità copertura + permeabilità oltre il 100%: segnalata con riserva sulle definizioni locali', () => {
    const result = computeScenario({
      areas,
      parameters: [
        param({ id: 'sc', formulaId: 'superficie_coperta_max', coefficient: 70, coefficientIsPercent: true, category: 'geometrico' }),
        param({ id: 'sp', formulaId: 'superficie_permeabile_min', direction: 'min', coefficient: 40, coefficientIsPercent: true, category: 'geometrico' }),
      ],
      projectValues,
    })
    expect(result.incompatibilities).toHaveLength(1)
    expect(result.incompatibilities[0].code).toBe('copertura_permeabilita_oltre_100')
    expect(result.incompatibilities[0].message).toContain('definizioni locali')
  })

  it('copertura + permeabilità al 100% esatto: nessuna incompatibilità', () => {
    const result = computeScenario({
      areas,
      parameters: [
        param({ id: 'sc', formulaId: 'superficie_coperta_max', coefficient: 70, coefficientIsPercent: true, category: 'geometrico' }),
        param({ id: 'sp', formulaId: 'superficie_permeabile_min', direction: 'min', coefficient: 30, coefficientIsPercent: true, category: 'geometrico' }),
      ],
      projectValues,
    })
    expect(result.incompatibilities).toHaveLength(0)
  })

  it('incompatibilità con coefficienti in frazione e in percentuale mescolati', () => {
    const result = computeScenario({
      areas,
      parameters: [
        param({ id: 'sc', formulaId: 'superficie_coperta_max', coefficient: 0.8, coefficientIsPercent: false, category: 'geometrico' }),
        param({ id: 'sp', formulaId: 'superficie_permeabile_min', direction: 'min', coefficient: 30, coefficientIsPercent: true, category: 'geometrico' }),
      ],
      projectValues,
    })
    expect(result.incompatibilities).toHaveLength(1)
    expect(result.incompatibilities[0].message).toContain('110%')
  })

  it('copertura disattivata: nessuna incompatibilità anche con somme oltre il 100%', () => {
    const result = computeScenario({
      areas,
      parameters: [
        param({ id: 'sc', formulaId: 'superficie_coperta_max', coefficient: 70, coefficientIsPercent: true, category: 'geometrico', active: false }),
        param({ id: 'sp', formulaId: 'superficie_permeabile_min', direction: 'min', coefficient: 40, coefficientIsPercent: true, category: 'geometrico' }),
      ],
      projectValues,
    })
    expect(result.incompatibilities).toHaveLength(0)
  })

  it('superfici di progetto oltre la fondiaria: incompatibilità segnalata', () => {
    const result = computeScenario({
      areas,
      parameters: [],
      projectValues: {
        ...projectValues,
        superficieCopertaProgetto: 500,
        superficiePermeabileProgetto: 800,
      },
    })
    expect(result.incompatibilities.some((i) => i.code === 'coperte_permeabili_oltre_fondiaria')).toBe(true)
  })

  it('nessun arrotondamento intermedio nei risultati dello scenario', () => {
    const result = computeScenario({
      areas: { superficieFondiaria: 1000 / 7, superficieTerritoriale: null },
      parameters: [param({ coefficient: 0.9 })],
      projectValues: { ...projectValues, slProgetto: 100 },
    })
    expect(result.checks[0].limit).toBe((1000 / 7) * 0.9)
    expect(result.checks[0].limit).not.toBe(Math.round(result.checks[0].limit as number))
  })

  it('la versione del motore è inclusa nel risultato', () => {
    const result = computeScenario(input())
    expect(result.engineVersion).toBe('1.0.0')
  })
})

describe('Versione parametri', () => {
  it('stesso set di parametri: stessa versione', () => {
    const a = computeParametersVersion([param()])
    const b = computeParametersVersion([param()])
    expect(a).toBe(b)
  })

  it('modifica di un coefficiente: versione diversa', () => {
    const a = computeParametersVersion([param({ coefficient: 0.8 })])
    const b = computeParametersVersion([param({ coefficient: 0.9 })])
    expect(a).not.toBe(b)
  })

  it('modifica della fonte normativa: versione diversa', () => {
    const a = computeParametersVersion([param({ normSource: 'RET art. 5' })])
    const b = computeParametersVersion([param({ normSource: 'NTA comunali' })])
    expect(a).not.toBe(b)
  })

  it('attivazione/disattivazione: versione diversa', () => {
    const a = computeParametersVersion([param({ active: true })])
    const b = computeParametersVersion([param({ active: false })])
    expect(a).not.toBe(b)
  })
})
