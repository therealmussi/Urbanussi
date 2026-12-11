import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useRepos } from '@/hooks/useRepos'
import { useAsync } from '@/hooks/useAsync'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { PageHeader, ConfirmButton } from '@/components/ui/misc'
import { EditProjectDialog } from '@/components/projects/EditProjectDialog'
import { LotTab } from '@/components/project/LotTab'
import { ParametersTab } from '@/components/project/ParametersTab'
import { ResultsTab } from '@/components/project/ResultsTab'
import { AnalysesTab } from '@/components/project/AnalysesTab'
import { updateProject } from '@/app/services'
import { t } from '@/i18n/it'
import type { LotData, Project, ProjectValues, Scenario } from '@/domain/types'

type TabId = 'lotto' | 'parametri' | 'risultati' | 'analisi'

const TABS: { id: TabId; label: string }[] = [
  { id: 'lotto', label: t('project.tabs.lot') },
  { id: 'parametri', label: t('project.tabs.parameters') },
  { id: 'risultati', label: t('project.tabs.results') },
  { id: 'analisi', label: t('project.tabs.analyses') },
]

function isTabId(value: string | null): value is TabId {
  return value === 'lotto' || value === 'parametri' || value === 'risultati' || value === 'analisi'
}

export function ProjectDetailPage({ projectId }: { projectId: string }) {
  const repos = useRepos()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [editOpen, setEditOpen] = useState(false)

  const projectState = useAsync(() => repos.projects.get(projectId), [repos, projectId])
  const analysesState = useAsync(() => repos.analyses.listByProject(projectId), [repos, projectId])

  const project = projectState.data
  const analyses = analysesState.data ?? []

  const reload = useCallback(() => {
    projectState.reload()
    analysesState.reload()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectState.reload, analysesState.reload])

  // Il progetto non esiste: rimanda all'elenco.
  useEffect(() => {
    if (!projectState.loading && !projectState.error && project === null) {
      navigate('/progetti', { replace: true })
    }
  }, [projectState.loading, projectState.error, project, navigate])

  if (projectState.loading && !project) {
    return <p className="text-sm text-muted-foreground">{t('common.loading')}</p>
  }
  if (projectState.error) {
    return <p className="text-sm text-destructive">{t('common.error')}</p>
  }
  if (!project) return null

  const tabParam = searchParams.get('tab')
  const activeTab: TabId = isTabId(tabParam) ? tabParam : 'lotto'
  const scenario = project.scenarios[0]

  const persistScenario = async (mutate: (p: Project) => Project) => {
    await updateProject(repos, mutate(project))
    reload()
  }

  const persistLot = (lot: LotData) =>
    persistScenario((p) => ({ ...p, scenarios: p.scenarios.map((s) => (s.id === scenario.id ? { ...s, lot } : s)) }))

  const persistProjectValues = (projectValues: ProjectValues) =>
    persistScenario((p) => ({
      ...p,
      scenarios: p.scenarios.map((s) => (s.id === scenario.id ? { ...s, projectValues } : s)),
    }))

  const persistParameters = (parameters: Scenario['parameters']) =>
    persistScenario((p) => ({
      ...p,
      scenarios: p.scenarios.map((s) => (s.id === scenario.id ? { ...s, parameters } : s)),
    }))

  return (
    <div className="space-y-6">
      <nav aria-label="Percorso">
        <Link to="/progetti" className="text-sm text-primary hover:underline">
          ← {t('project.backToProjects')}
        </Link>
      </nav>

      <PageHeader
        title={project.name}
        description={project.description || undefined}
        actions={
          <>
            {project.archived ? <Badge variant="muted">{t('status.archived')}</Badge> : null}
            <Button variant="outline" onClick={() => setEditOpen(true)}>
              {t('projects.edit')}
            </Button>
            <ConfirmButton
              message={t('projects.confirmDelete')}
              onConfirm={async () => {
                await repos.projects.delete(project.id)
                navigate('/progetti')
              }}
              label={t('projects.delete')}
              testId="elimina-progetto"
            />
          </>
        }
      />

      <div role="tablist" aria-label={t('project.tabs.lot')} className="flex gap-1 border-b border-border">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setSearchParams({ tab: tab.id })}
            className={`rounded-t-md px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === tab.id
                ? 'border-b-2 border-primary text-primary'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'lotto' ? (
        <LotTab
          lot={scenario.lot}
          projectValues={scenario.projectValues}
          onLotChange={persistLot}
          onProjectValuesChange={persistProjectValues}
        />
      ) : null}
      {activeTab === 'parametri' ? (
        <ParametersTab parameters={scenario.parameters} onChange={persistParameters} />
      ) : null}
      {activeTab === 'risultati' ? (
        <ResultsTab project={project} scenario={scenario} onAnalysisSaved={reload} />
      ) : null}
      {activeTab === 'analisi' ? (
        <AnalysesTab
          analyses={analyses.filter((a) => a.scenarioId === scenario.id)}
          scenario={scenario}
          onDelete={async (id) => {
            await repos.analyses.delete(id)
            reload()
          }}
          onRestore={async (updatedScenario) => {
            await persistScenario((p) => ({
              ...p,
              scenarios: p.scenarios.map((s) => (s.id === scenario.id ? updatedScenario : s)),
            }))
          }}
        />
      ) : null}

      {editOpen ? (
        <EditProjectDialog project={project} onClose={() => setEditOpen(false)} onSaved={reload} />
      ) : null}
    </div>
  )
}
