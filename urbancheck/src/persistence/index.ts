import { createMemoryRepositories } from './memory'
import { createIndexedDbRepositories } from './indexedDb'
import type { Repositories } from './types'

export type { ProjectRepository, AnalysisRepository, Repositories } from './types'
export { createMemoryRepositories } from './memory'

let cached: Promise<Repositories> | null = null

/**
 * Restituisce i repository dell'app. In ambiente browser usa IndexedDB;
 * se IndexedDB non è disponibile (test, ambienti restrittivi) ricade
 * sulla implementazione in memoria della sessione corrente.
 */
export function getRepositories(): Promise<Repositories> {
  if (!cached) {
    cached = (async () => {
      if (typeof indexedDB === 'undefined') return createMemoryRepositories()
      try {
        return await createIndexedDbRepositories()
      } catch (error) {
        console.error('IndexedDB non disponibile, uso la memoria di sessione', error)
        return createMemoryRepositories()
      }
    })()
  }
  return cached
}
