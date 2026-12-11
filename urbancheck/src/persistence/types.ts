import type { AnalysisSnapshot, Project } from '../domain/types'

export interface ProjectRepository {
  list(): Promise<Project[]>
  get(id: string): Promise<Project | null>
  save(project: Project): Promise<void>
  delete(id: string): Promise<void>
}

export interface AnalysisRepository {
  listByProject(projectId: string): Promise<AnalysisSnapshot[]>
  listAll(): Promise<AnalysisSnapshot[]>
  get(id: string): Promise<AnalysisSnapshot | null>
  save(analysis: AnalysisSnapshot): Promise<void>
  delete(id: string): Promise<void>
}

export interface Repositories {
  projects: ProjectRepository
  analyses: AnalysisRepository
}
