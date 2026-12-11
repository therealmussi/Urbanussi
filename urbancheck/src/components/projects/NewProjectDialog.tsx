import { useState } from 'react'
import { z } from 'zod'
import { Dialog } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input, Label, FieldError } from '@/components/ui/input'
import { createProject } from '@/app/services'
import { useRepos } from '@/hooks/useRepos'
import { t } from '@/i18n/it'

const schema = z.object({
  name: z.string().trim().min(1, t('projects.nameRequired')),
  description: z.string(),
})

/**
 * Dialog di creazione progetto. `open` può essere controllato dall'esterno
 * (es. query `?nuova=1` dalla sidebar).
 */
export function NewProjectDialog({
  open,
  onClose,
  onCreated,
}: {
  open: boolean
  onClose: () => void
  onCreated: (projectId: string) => void
}) {
  const repos = useRepos()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const reset = () => {
    setName('')
    setDescription('')
    setError(null)
    setSubmitting(false)
  }

  const handleCreate = async () => {
    const parsed = schema.safeParse({ name, description })
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? t('common.error'))
      return
    }
    setSubmitting(true)
    try {
      const project = await createProject(repos, parsed.data.name, parsed.data.description)
      reset()
      onCreated(project.id)
    } catch (err) {
      setError(err instanceof Error ? err.message : t('common.error'))
      setSubmitting(false)
    }
  }

  return (
    <Dialog
      open={open}
      onClose={() => {
        reset()
        onClose()
      }}
      title={t('projects.create')}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            {t('projects.cancel')}
          </Button>
          <Button onClick={handleCreate} disabled={submitting} data-testid="crea-progetto">
            {t('projects.create')}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="new-project-name">{t('projects.name')}</Label>
          <Input
            id="new-project-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={error ? true : undefined}
            data-testid="nuovo-progetto-nome"
            autoFocus
          />
          <FieldError>{error}</FieldError>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="new-project-description">{t('projects.description')}</Label>
          <Input
            id="new-project-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
      </div>
    </Dialog>
  )
}
