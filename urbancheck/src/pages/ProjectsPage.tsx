import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useRepos } from '@/hooks/useRepos'
import { useAsync } from '@/hooks/useAsync'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ConfirmButton, EmptyState, PageHeader } from '@/components/ui/misc'
import { NewProjectDialog } from '@/components/projects/NewProjectDialog'
import { EditProjectDialog } from '@/components/projects/EditProjectDialog'
import { duplicateProject, updateProject } from '@/app/services'
import { t } from '@/i18n/it'
import { formatDateTime } from '@/lib/format'
import type { Project } from '@/domain/types'

function ProjectRow({ project, onChanged, onEdit }: { project: Project; onChanged: () => void; onEdit: (p: Project) => void }) {
  const repos = useRepos()
  const navigate = useNavigate()

  const archive = async () => {
    await updateProject(repos, { ...project, archived: !project.archived })
    onChanged()
  }

  const duplicate = async () => {
    const copy = await duplicateProject(repos, project.id)
    if (copy) onChanged()
  }

  const remove = async () => {
    await repos.projects.delete(project.id)
    onChanged()
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <CardTitle>{project.name}</CardTitle>
          {project.archived ? <Badge variant="muted">{t('status.archived')}</Badge> : null}
        </div>
        {project.description ? (
          <p className="text-sm text-muted-foreground">{project.description}</p>
        ) : null}
        <p className="text-xs text-muted-foreground">
          {project.scenarios.length}{' '}
          {project.scenarios.length === 1 ? t('projects.scenarios') : t('projects.scenariosPlural')} ·{' '}
          {t('projects.updatedAt')} {formatDateTime(project.updatedAt)}
        </p>
      </CardHeader>
      <CardContent className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          onClick={() => navigate(`/progetti/${project.id}`)}
          data-testid={`apri-progetto-${project.name}`}
        >
          {t('dashboard.openProject')}
        </Button>
        <Button size="sm" variant="outline" onClick={() => onEdit(project)}>
          {t('projects.edit')}
        </Button>
        <Button size="sm" variant="outline" onClick={duplicate} data-testid={`duplica-${project.name}`}>
          {t('projects.duplicate')}
        </Button>
        <Button size="sm" variant="outline" onClick={archive} data-testid={`archivia-${project.name}`}>
          {project.archived ? t('projects.unarchive') : t('projects.archive')}
        </Button>
        <ConfirmButton
          message={t('projects.confirmDelete')}
          onConfirm={remove}
          label={t('projects.delete')}
          testId={`elimina-${project.name}`}
        />
      </CardContent>
    </Card>
  )
}

export function ProjectsPage() {
  const repos = useRepos()
  const navigate = useNavigate()
  const params = useParams()
  const showArchived = params['*'] === 'archiviati'
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Project | null>(null)
  const projects = useAsync(() => repos.projects.list(), [repos])

  const filtered = (projects.data ?? []).filter((p) => p.archived === showArchived)

  return (
    <div className="space-y-6">
      <PageHeader
        title={showArchived ? t('projects.archivedTab') : t('projects.title')}
        actions={
          !showArchived ? (
            <Button onClick={() => setDialogOpen(true)} data-testid="progetti-nuovo">
              {t('projects.create')}
            </Button>
          ) : undefined
        }
      />

      {projects.loading ? (
        <p className="text-sm text-muted-foreground">{t('common.loading')}</p>
      ) : filtered.length === 0 ? (
        <EmptyState
          title={t('projects.empty')}
          action={
            !showArchived ? (
              <Button onClick={() => setDialogOpen(true)}>{t('projects.create')}</Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {filtered.map((project) => (
            <ProjectRow
              key={project.id}
              project={project}
              onChanged={projects.reload}
              onEdit={setEditing}
            />
          ))}
        </div>
      )}

      <NewProjectDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onCreated={(id) => navigate(`/progetti/${id}`)}
      />
      {editing ? (
        <EditProjectDialog
          project={editing}
          onClose={() => setEditing(null)}
          onSaved={projects.reload}
        />
      ) : null}
    </div>
  )
}
