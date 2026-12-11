import { useState } from 'react'
import { z } from 'zod'
import { Dialog } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input, Label, FieldError, Textarea } from '@/components/ui/input'
import { updateProject } from '@/app/services'
import { useRepos } from '@/hooks/useRepos'
import { t } from '@/i18n/it'
import type { Project } from '@/domain/types'

const schema = z.object({
  name: z.string().trim().min(1, t('projects.nameRequired')),
  description: z.string(),
})

export function EditProjectDialog({
  project,
  onClose,
  onSaved,
}: {
  project: Project
  onClose: () => void
  onSaved: () => void
}) {
  const repos = useRepos()
  const [name, setName] = useState(project.name)
  const [description, setDescription] = useState(project.description)
  const [error, setError] = useState<string | null>(null)

  const handleSave = async () => {
    const parsed = schema.safeParse({ name, description })
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? t('common.error'))
      return
    }
    await updateProject(repos, { ...project, name: parsed.data.name, description: parsed.data.description })
    onSaved()
    onClose()
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={t('projects.edit')}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            {t('projects.cancel')}
          </Button>
          <Button onClick={handleSave}>{t('projects.save')}</Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="edit-project-name">{t('projects.name')}</Label>
          <Input
            id="edit-project-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={error ? true : undefined}
          />
          <FieldError>{error}</FieldError>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="edit-project-description">{t('projects.description')}</Label>
          <Textarea
            id="edit-project-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
      </div>
    </Dialog>
  )
}
