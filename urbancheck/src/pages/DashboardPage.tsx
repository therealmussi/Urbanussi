import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useRepos } from '@/hooks/useRepos'
import { useAsync } from '@/hooks/useAsync'
import { StatCard, Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { EmptyState, PageHeader } from '@/components/ui/misc'
import { NewProjectDialog } from '@/components/projects/NewProjectDialog'
import { t } from '@/i18n/it'
import { formatDateTime } from '@/lib/format'

export function DashboardPage() {
  const repos = useRepos()
  const navigate = useNavigate()
  const [dialogOpen, setDialogOpen] = useState(false)

  const projects = useAsync(() => repos.projects.list(), [repos])
  const analyses = useAsync(() => repos.analyses.listAll(), [repos])

  const activeProjects = (projects.data ?? []).filter((p) => !p.archived)
  const recentProjects = activeProjects.slice(0, 5)
  const recentAnalyses = (analyses.data ?? []).slice(0, 5)

  const navigateToProject = (projectId: string) => {
    navigate(`/progetti/${projectId}`)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('dashboard.title')}
        description={t('dashboard.subtitle')}
        actions={
          <Button onClick={() => setDialogOpen(true)} data-testid="dashboard-nuova-analisi">
            {t('nav.newAnalysis')}
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          label={t('dashboard.projectsCount')}
          value={<span data-testid="stat-progetti">{activeProjects.length}</span>}
        />
        <StatCard
          label={t('dashboard.analysesCount')}
          value={<span data-testid="stat-analisi">{(analyses.data ?? []).length}</span>}
        />
      </div>

      <section aria-label={t('dashboard.recentProjects')}>
        <h2 className="mb-3 text-lg font-semibold">{t('dashboard.recentProjects')}</h2>
        {projects.loading ? (
          <p className="text-sm text-muted-foreground">{t('common.loading')}</p>
        ) : recentProjects.length === 0 ? (
          <EmptyState
            title={t('dashboard.noProjects')}
            action={
              <Button onClick={() => setDialogOpen(true)} data-testid="empty-nuova-analisi">
                {t('nav.newAnalysis')}
              </Button>
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {recentProjects.map((project) => (
              <Card key={project.id}>
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="truncate">{project.name}</CardTitle>
                    {project.archived ? <Badge variant="muted">{t('status.archived')}</Badge> : null}
                  </div>
                  {project.description ? (
                    <p className="line-clamp-2 text-sm text-muted-foreground">{project.description}</p>
                  ) : null}
                </CardHeader>
                <CardContent className="flex items-center justify-between">
                  <p className="text-xs text-muted-foreground">
                    {t('projects.updatedAt')} {formatDateTime(project.updatedAt)}
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigateToProject(project.id)}
                    data-testid={`apri-progetto-${project.name}`}
                  >
                    {t('dashboard.openProject')}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section aria-label={t('dashboard.recentAnalyses')}>
        <h2 className="mb-3 text-lg font-semibold">{t('dashboard.recentAnalyses')}</h2>
        {recentAnalyses.length === 0 ? (
          <EmptyState title={t('dashboard.noAnalyses')} />
        ) : (
          <div className="overflow-hidden rounded-lg border border-border bg-card">
            <table className="w-full text-sm">
              <thead className="bg-muted text-left text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-4 py-2 font-medium">{t('project.analysesSection.title')}</th>
                  <th className="px-4 py-2 font-medium">{t('project.analysesSection.createdAt')}</th>
                  <th className="px-4 py-2 font-medium">{t('project.analysesSection.engineVersion')}</th>
                  <th className="px-4 py-2" />
                </tr>
              </thead>
              <tbody>
                {recentAnalyses.map((analysis) => (
                  <tr key={analysis.id} className="border-t border-border">
                    <td className="px-4 py-2 font-medium">{analysis.name}</td>
                    <td className="px-4 py-2 text-muted-foreground">{formatDateTime(analysis.createdAt)}</td>
                    <td className="px-4 py-2 font-mono text-xs">{analysis.engineVersion}</td>
                    <td className="px-4 py-2 text-right">
                      <Link
                        to={`/progetti/${analysis.projectId}?tab=analisi`}
                        className="text-xs font-medium text-primary hover:underline"
                      >
                        {t('project.analysesSection.view')}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <NewProjectDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onCreated={navigateToProject}
      />
    </div>
  )
}
