import type { AnalysisSnapshot, Project, Scenario, ScenarioResult } from '@/domain/types'
import { ENGINE_VERSION } from '@/domain/types'
import { createDefaultParameters, createDefaultProjectValues } from '@/domain/defaults'
import { createId } from '@/lib/id'
import { computeParametersVersion } from '@/engine/parametersVersion'
import type { Repositories } from '@/persistence'

function now(): string {
  return new Date().toISOString()
}

export function createScenario(projectId: string, name: string): Scenario {
  return {
    id: createId('scn'),
    projectId,
    name,
    createdAt: now(),
    lot: {
      nome: name,
      comune: '',
      provincia: '',
      indirizzo: '',
      foglioParticella: '',
      zona: '',
      note: '',
      superficieFondiaria: null,
      superficieTerritoriale: null,
    },
    parameters: createDefaultParameters(),
    projectValues: createDefaultProjectValues(),
  }
}

export async function createProject(
  repos: Repositories,
  name: string,
  description: string,
): Promise<Project> {
  const timestamp = now()
  const project: Project = {
    id: createId('prj'),
    name,
    description,
    createdAt: timestamp,
    updatedAt: timestamp,
    archived: false,
    scenarios: [createScenario(createId('prj'), 'Scenario base')],
  }
  const scenario = project.scenarios[0]
  scenario.projectId = project.id
  scenario.lot.nome = name
  await repos.projects.save(project)
  return project
}

export async function duplicateProject(
  repos: Repositories,
  projectId: string,
): Promise<Project | null> {
  const source = await repos.projects.get(projectId)
  if (!source) return null
  const timestamp = now()
  const newId = createId('prj')
  const copy: Project = {
    ...structuredClone(source),
    id: newId,
    name: `${source.name} (copia)`,
    createdAt: timestamp,
    updatedAt: timestamp,
    archived: false,
    scenarios: source.scenarios.map((scenario) => ({
      ...structuredClone(scenario),
      id: createId('scn'),
      projectId: newId,
    })),
  }
  await repos.projects.save(copy)
  return copy
}

export async function updateProject(
  repos: Repositories,
  project: Project,
): Promise<void> {
  const updated: Project = { ...project, updatedAt: now() }
  await repos.projects.save(updated)
}

export async function duplicateScenario(
  repos: Repositories,
  project: Project,
  scenarioId: string,
): Promise<void> {
  const source = project.scenarios.find((s) => s.id === scenarioId)
  if (!source) return
  const copy: Scenario = {
    ...structuredClone(source),
    id: createId('scn'),
    name: `${source.name} (copia)`,
    createdAt: now(),
  }
  const updated: Project = {
    ...project,
    updatedAt: now(),
    scenarios: [...project.scenarios, copy],
  }
  await repos.projects.save(updated)
}

export async function saveAnalysisSnapshot(
  repos: Repositories,
  project: Project,
  scenario: Scenario,
  results: ScenarioResult,
  name: string,
): Promise<AnalysisSnapshot> {
  const snapshot: AnalysisSnapshot = {
    id: createId('anl'),
    projectId: project.id,
    scenarioId: scenario.id,
    name,
    createdAt: now(),
    engineVersion: ENGINE_VERSION,
    parametersVersion: computeParametersVersion(scenario.parameters),
    inputs: {
      lot: structuredClone(scenario.lot),
      parameters: structuredClone(scenario.parameters),
      projectValues: structuredClone(scenario.projectValues),
    },
    results: structuredClone(results),
  }
  await repos.analyses.save(snapshot)
  return snapshot
}

/** Ricostruisce lo scenario dallo snapshot, per il ripristino nel progetto. */
export function snapshotToScenario(scenario: Scenario, snapshot: AnalysisSnapshot): Scenario {
  return {
    ...scenario,
    lot: structuredClone(snapshot.inputs.lot),
    parameters: structuredClone(snapshot.inputs.parameters),
    projectValues: structuredClone(snapshot.inputs.projectValues),
  }
}
