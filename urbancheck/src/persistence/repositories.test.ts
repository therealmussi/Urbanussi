import { beforeEach, describe, expect, it } from 'vitest'
import 'fake-indexeddb/auto'
import type { Project, Scenario, AnalysisSnapshot } from '../domain/types'
import { createDefaultParameters, createDefaultProjectValues } from '../domain/defaults'
import { createIndexedDbRepositories } from './indexedDb'
import { createMemoryRepositories } from './memory'
import { computeScenario } from '../engine/engine'
import { computeParametersVersion } from '../engine/parametersVersion'
import type { Repositories } from './types'

function makeScenario(projectId: string): Scenario {
  return {
    id: 'sc-1',
    projectId,
    name: 'Scenario base',
    createdAt: '2025-01-01T00:00:00.000Z',
    lot: {
      nome: 'Lotto via Roma',
      comune: 'Milano',
      provincia: 'MI',
      indirizzo: 'Via Roma 1',
      foglioParticella: 'Foglio 12 - Part. 345',
      zona: 'Zona B2',
      note: '',
      superficieFondiaria: 1200,
      superficieTerritoriale: null,
    },
    parameters: createDefaultParameters().map((p) =>
      p.id === 'param-sl-max-fondiaria' ? { ...p, coefficient: 0.8 } : p,
    ),
    projectValues: createDefaultProjectValues(),
  }
}

function makeProject(): Project {
  return {
    id: 'proj-1',
    name: 'Progetto test',
    description: '',
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
    archived: false,
    scenarios: [makeScenario('proj-1')],
  }
}

function makeAnalysis(): AnalysisSnapshot {
  const project = makeProject()
  const scenario = project.scenarios[0]
  const results = computeScenario({
    areas: {
      superficieFondiaria: scenario.lot.superficieFondiaria,
      superficieTerritoriale: scenario.lot.superficieTerritoriale,
    },
    parameters: scenario.parameters,
    projectValues: scenario.projectValues,
  })
  return {
    id: 'an-1',
    projectId: project.id,
    scenarioId: scenario.id,
    name: 'Analisi iniziale',
    createdAt: '2025-01-02T00:00:00.000Z',
    engineVersion: results.engineVersion,
    parametersVersion: computeParametersVersion(scenario.parameters),
    inputs: {
      lot: scenario.lot,
      parameters: scenario.parameters,
      projectValues: scenario.projectValues,
    },
    results,
  }
}

describe.each([
  ['in-memory', () => Promise.resolve(createMemoryRepositories())],
  [
    'IndexedDB',
    () =>
      createIndexedDbRepositories(`urbancheck-test-${Math.random().toString(36).slice(2)}`),
  ],
])('Repository (%s)', (_name, factory) => {
  let repos: Repositories

  beforeEach(async () => {
    repos = await factory()
  })

  it('salva e rilegge un progetto senza perdita di dati', async () => {
    const project = makeProject()
    await repos.projects.save(project)
    const reloaded = await repos.projects.get('proj-1')
    expect(reloaded).not.toBeNull()
    expect(reloaded?.name).toBe('Progetto test')
    expect(reloaded?.scenarios[0].lot.superficieFondiaria).toBe(1200)
    expect(reloaded?.scenarios[0].parameters).toHaveLength(5)
  })

  it('elenca i progetti aggiornando la priorità', async () => {
    const older = { ...makeProject(), id: 'a', updatedAt: '2025-01-01T00:00:00.000Z' }
    const newer = { ...makeProject(), id: 'b', updatedAt: '2025-02-01T00:00:00.000Z' }
    await repos.projects.save(older)
    await repos.projects.save(newer)
    const list = await repos.projects.list()
    expect(list.map((p) => p.id)).toEqual(['b', 'a'])
  })

  it('elimina un progetto e le sue analisi', async () => {
    await repos.projects.save(makeProject())
    await repos.analyses.save(makeAnalysis())
    await repos.projects.delete('proj-1')
    expect(await repos.projects.get('proj-1')).toBeNull()
    expect(await repos.analyses.listByProject('proj-1')).toHaveLength(0)
  })

  it('salva e rilegge uno snapshot di analisi con risultati e versione motore', async () => {
    await repos.projects.save(makeProject())
    const analysis = makeAnalysis()
    await repos.analyses.save(analysis)
    const reloaded = await repos.analyses.get('an-1')
    expect(reloaded).not.toBeNull()
    expect(reloaded?.engineVersion).toBe('1.0.0')
    expect(reloaded?.results.checks).toHaveLength(5)
    expect(reloaded?.inputs.parameters).toHaveLength(5)
  })

  it('rifiuta un progetto corrotto al salvataggio', async () => {
    await expect(
      repos.projects.save({ ...makeProject(), name: '' } as Project),
    ).rejects.toThrow()
  })

  it('elenco analisi ordinato dal più recente', async () => {
    await repos.projects.save(makeProject())
    const first = makeAnalysis()
    const second = { ...makeAnalysis(), id: 'an-2', createdAt: '2025-03-01T00:00:00.000Z' }
    await repos.analyses.save(first)
    await repos.analyses.save(second)
    const list = await repos.analyses.listByProject('proj-1')
    expect(list.map((a) => a.id)).toEqual(['an-2', 'an-1'])
    const all = await repos.analyses.listAll()
    expect(all).toHaveLength(2)
  })
})
