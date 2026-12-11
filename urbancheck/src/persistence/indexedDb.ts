import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { AnalysisSnapshot, Project } from '../domain/types'
import { projectSchema, analysisSnapshotSchema } from '../domain/schemas'
import type { ProjectRepository, AnalysisRepository, Repositories } from './types'

interface UrbanCheckDB extends DBSchema {
  projects: {
    key: string
    value: Project
    indexes: { 'by-updatedAt': string }
  }
  analyses: {
    key: string
    value: AnalysisSnapshot
    indexes: { 'by-projectId': string; 'by-createdAt': string }
  }
}

const DB_NAME = 'urbancheck'
const DB_VERSION = 1

async function open(name: string): Promise<IDBPDatabase<UrbanCheckDB>> {
  return openDB<UrbanCheckDB>(name, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('projects')) {
        const projects = db.createObjectStore('projects', { keyPath: 'id' })
        projects.createIndex('by-updatedAt', 'updatedAt')
      }
      if (!db.objectStoreNames.contains('analyses')) {
        const analyses = db.createObjectStore('analyses', { keyPath: 'id' })
        analyses.createIndex('by-projectId', 'projectId')
        analyses.createIndex('by-createdAt', 'createdAt')
      }
    },
  })
}

/** Valida i dati letti dal database: un documento corrotto non entra nell'app. */
function parseProject(value: unknown): Project | null {
  const result = projectSchema.safeParse(value)
  return result.success ? result.data : null
}

function parseAnalysis(value: unknown): AnalysisSnapshot | null {
  const result = analysisSnapshotSchema.safeParse(value)
  return result.success ? result.data : null
}

export async function createIndexedDbRepositories(
  dbName: string = DB_NAME,
): Promise<Repositories> {
  const db = await open(dbName)

  const projects: ProjectRepository = {
    async list() {
      const all = await db.getAllFromIndex('projects', 'by-updatedAt')
      return all
        .map(parseProject)
        .filter((p): p is Project => p !== null)
        .reverse()
    },
    async get(id) {
      const value = await db.get('projects', id)
      return value ? parseProject(value) : null
    },
    async save(project) {
      const parsed = projectSchema.parse(project)
      await db.put('projects', parsed)
    },
    async delete(id) {
      await db.delete('projects', id)
      const analyses = await db.getAllFromIndex('analyses', 'by-projectId', id)
      for (const analysis of analyses) {
        await db.delete('analyses', analysis.id)
      }
    },
  }

  const analyses: AnalysisRepository = {
    async listByProject(projectId) {
      const all = await db.getAllFromIndex('analyses', 'by-projectId', projectId)
      return all
        .map(parseAnalysis)
        .filter((a): a is AnalysisSnapshot => a !== null)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    },
    async listAll() {
      const all = await db.getAllFromIndex('analyses', 'by-createdAt')
      return all
        .map(parseAnalysis)
        .filter((a): a is AnalysisSnapshot => a !== null)
        .reverse()
    },
    async get(id) {
      const value = await db.get('analyses', id)
      return value ? parseAnalysis(value) : null
    },
    async save(analysis) {
      const parsed = analysisSnapshotSchema.parse(analysis)
      await db.put('analyses', parsed)
    },
    async delete(id) {
      await db.delete('analyses', id)
    },
  }

  return { projects, analyses }
}
