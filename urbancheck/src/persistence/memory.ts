import type { AnalysisSnapshot, Project } from '../domain/types'
import { analysisSnapshotSchema, projectSchema } from '../domain/schemas'
import type { ProjectRepository, AnalysisRepository, Repositories } from './types'

/** Implementazione in memoria, usata nei test unitari e come fallback. */
export function createMemoryRepositories(): Repositories {
  const projects = new Map<string, Project>()
  const analyses = new Map<string, AnalysisSnapshot>()

  const projectRepo: ProjectRepository = {
    async list() {
      return [...projects.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    },
    async get(id) {
      return projects.get(id) ?? null
    },
    async save(project) {
      const parsed = projectSchema.parse(project)
      projects.set(parsed.id, structuredClone(parsed))
    },
    async delete(id) {
      projects.delete(id)
      for (const [analysisId, analysis] of analyses) {
        if (analysis.projectId === id) analyses.delete(analysisId)
      }
    },
  }

  const analysisRepo: AnalysisRepository = {
    async listByProject(projectId) {
      return [...analyses.values()]
        .filter((a) => a.projectId === projectId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    },
    async listAll() {
      return [...analyses.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    },
    async get(id) {
      return analyses.get(id) ?? null
    },
    async save(analysis) {
      const parsed = analysisSnapshotSchema.parse(analysis)
      analyses.set(parsed.id, structuredClone(parsed))
    },
    async delete(id) {
      analyses.delete(id)
    },
  }

  return { projects: projectRepo, analyses: analysisRepo }
}
