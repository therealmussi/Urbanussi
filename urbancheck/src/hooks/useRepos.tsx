import { createContext, useContext, type ReactNode } from 'react'
import { useEffect, useState } from 'react'
import { getRepositories } from '@/persistence'
import type { Repositories } from '@/persistence'

const RepositoriesContext = createContext<Repositories | null>(null)

export function RepositoriesProvider({ children }: { children: ReactNode }) {
  const [repos, setRepos] = useState<Repositories | null>(null)

  useEffect(() => {
    let cancelled = false
    getRepositories().then((r) => {
      if (!cancelled) setRepos(r)
    })
    return () => {
      cancelled = true
    }
  }, [])

  if (!repos) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
        Caricamento…
      </div>
    )
  }

  return <RepositoriesContext.Provider value={repos}>{children}</RepositoriesContext.Provider>
}

export function useRepos(): Repositories {
  const repos = useContext(RepositoriesContext)
  if (!repos) throw new Error('RepositoriesProvider mancante')
  return repos
}
