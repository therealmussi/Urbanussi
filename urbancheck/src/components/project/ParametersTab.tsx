import { useState } from 'react'
import { Card, CardContent, CardHeader, CardDescription } from '@/components/ui/card'
import { Input, Label, Select, FieldError } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge, OriginBadge, SourceBadge } from '@/components/ui/badge'
import { Dialog } from '@/components/ui/dialog'
import { ConfirmButton } from '@/components/ui/misc'
import { NumberField } from './NumberField'
import { FORMULAS, baseAreaName, coefficientName } from '@/engine/formulas'
import { t } from '@/i18n/it'
import type {
  CoefficientBase,
  FormulaId,
  OriginKind,
  ParameterDefinition,
  SourceVerification,
} from '@/domain/types'
import { createId } from '@/lib/id'

const CATEGORY_LABEL: Record<string, string> = {
  superficie: 'category_superficie',
  volume: 'category_volume',
  geometrico: 'category_geometrico',
  dimensionale: 'category_dimensionale',
  funzionale: 'category_funzionale',
}

function ParameterCard({
  parameter,
  canDelete,
  onChange,
  onDelete,
}: {
  parameter: ParameterDefinition
  canDelete: boolean
  onChange: (p: ParameterDefinition) => void
  onDelete: () => void
}) {
  const set = <K extends keyof ParameterDefinition>(key: K, value: ParameterDefinition[K]) =>
    onChange({ ...parameter, [key]: value })

  const formula = FORMULAS[parameter.formulaId]
  const baseSelectable =
    parameter.formulaId === 'sl_max' || parameter.formulaId === 'volume_max'

  return (
    <Card data-testid={`parametro-${parameter.id}`}>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 flex-1 space-y-1.5">
            <Label htmlFor={`${parameter.id}-name`}>{t('project.parametersSection.name')}</Label>
            <Input
              id={`${parameter.id}-name`}
              value={parameter.name}
              onChange={(e) => set('name', e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2 pt-1">
            <Badge variant={parameter.active ? 'success' : 'muted'}>
              {parameter.active ? t('project.parametersSection.active') : t('project.resultsSection.status_non_applicabile')}
            </Badge>
            <Badge variant="muted">{parameter.direction === 'max' ? t('project.parametersSection.max') : t('project.parametersSection.min')}</Badge>
          </div>
        </div>
        <CardDescription>
          {formula.expression} · {t('project.parametersSection.category')}: {t(`project.parametersSection.${CATEGORY_LABEL[parameter.category]}`)} ·{' '}
          {t('project.parametersSection.unit')}: {parameter.unit === 'm2' ? 'm²' : parameter.unit === 'm3' ? 'm³' : 'm'}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 md:grid-cols-3">
          <NumberField
            id={`${parameter.id}-coefficient`}
            label={t('project.parametersSection.coefficient')}
            hint={
              parameter.coefficientIsPercent
                ? `${t('project.parametersSection.coefficientPercentHint')} — ${coefficientName(parameter.formulaId)}`
                : coefficientName(parameter.formulaId)
            }
            value={parameter.coefficient}
            onChange={(v) => set('coefficient', v)}
            testId={`${parameter.id}-coefficient`}
          />
          {baseSelectable ? (
            <div className="space-y-1.5">
              <Label htmlFor={`${parameter.id}-base`}>{t('project.parametersSection.base')}</Label>
              <Select
                id={`${parameter.id}-base`}
                value={parameter.base}
                onChange={(e) => set('base', e.target.value as CoefficientBase)}
                data-testid={`${parameter.id}-base`}
              >
                <option value="fondiaria">{t('project.parametersSection.fondiaria')}</option>
                <option value="territoriale">{t('project.parametersSection.territoriale')}</option>
              </Select>
            </div>
          ) : (
            <div className="space-y-1.5">
              <Label>{t('project.parametersSection.base')}</Label>
              <p className="text-sm text-muted-foreground">
                {baseAreaName(parameter.formulaId, parameter.base)}
              </p>
            </div>
          )}
          <div className="flex items-end gap-2 pb-1">
            <input
              type="checkbox"
              id={`${parameter.id}-active`}
              checked={parameter.active}
              onChange={(e) => set('active', e.target.checked)}
              className="h-4 w-4"
              data-testid={`${parameter.id}-active`}
            />
            <Label htmlFor={`${parameter.id}-active`}>{t('project.parametersSection.active')}</Label>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor={`${parameter.id}-source`}>{t('project.parametersSection.normSource')}</Label>
            <Input
              id={`${parameter.id}-source`}
              value={parameter.normSource}
              onChange={(e) => set('normSource', e.target.value)}
              placeholder="Es. R.E.T. / NTA Comunali / D.M. 1444/68"
              data-testid={`${parameter.id}-source`}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`${parameter.id}-article`}>{t('project.parametersSection.article')}</Label>
            <Input
              id={`${parameter.id}-article`}
              value={parameter.article}
              onChange={(e) => set('article', e.target.value)}
              placeholder="Es. Art. 5, comma 2"
              data-testid={`${parameter.id}-article`}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`${parameter.id}-verification`}>
              {t('project.parametersSection.sourceVerification')}
            </Label>
            <Select
              id={`${parameter.id}-verification`}
              value={parameter.sourceVerification}
              onChange={(e) => set('sourceVerification', e.target.value as SourceVerification)}
            >
              <option value="da_verificare">{t('project.parametersSection.source_da_verificare')}</option>
              <option value="verificata">{t('project.parametersSection.source_verificata')}</option>
              <option value="non_verificabile">{t('project.parametersSection.source_non_verificabile')}</option>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`${parameter.id}-origin`}>{t('project.parametersSection.origin')}</Label>
            <Select
              id={`${parameter.id}-origin`}
              value={parameter.origin}
              onChange={(e) => set('origin', e.target.value as OriginKind)}
            >
              <option value="inserito">{t('project.parametersSection.origin_inserito')}</option>
              <option value="importato">{t('project.parametersSection.origin_importato')}</option>
              <option value="derivato">{t('project.parametersSection.origin_derivato')}</option>
            </Select>
          </div>
          <div className="space-y-1.5 md:col-span-2">
            <Label htmlFor={`${parameter.id}-notes`}>{t('project.parametersSection.notes')}</Label>
            <Input
              id={`${parameter.id}-notes`}
              value={parameter.notes}
              onChange={(e) => set('notes', e.target.value)}
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <SourceBadge value={parameter.sourceVerification} />
            <OriginBadge value={parameter.origin} />
          </div>
          {canDelete ? (
            <ConfirmButton
              message={t('project.parametersSection.confirmDeleteParameter')}
              onConfirm={onDelete}
              label={t('project.parametersSection.deleteParameter')}
              testId={`${parameter.id}-delete`}
            />
          ) : null}
        </div>
      </CardContent>
    </Card>
  )
}

const ADDABLE_FORMULAS: { id: FormulaId; label: string }[] = [
  { id: 'sl_max', label: FORMULAS.sl_max.label },
  { id: 'volume_max', label: FORMULAS.volume_max.label },
  { id: 'superficie_coperta_max', label: FORMULAS.superficie_coperta_max.label },
  { id: 'superficie_permeabile_min', label: FORMULAS.superficie_permeabile_min.label },
]

export function ParametersTab({
  parameters,
  onChange,
}: {
  parameters: ParameterDefinition[]
  onChange: (parameters: ParameterDefinition[]) => void
}) {
  const [addOpen, setAddOpen] = useState(false)
  const [newFormula, setNewFormula] = useState<FormulaId>('sl_max')
  const [newName, setNewName] = useState('')
  const [error, setError] = useState<string | null>(null)

  const addParameter = () => {
    if (newName.trim() === '') {
      setError(t('project.parametersSection.nameRequired'))
      return
    }
    const formula = FORMULAS[newFormula]
    const parameter: ParameterDefinition = {
      id: createId('param'),
      name: newName.trim(),
      unit: formula.unit,
      formulaId: newFormula,
      coefficient: null,
      coefficientIsPercent:
        newFormula === 'superficie_coperta_max' || newFormula === 'superficie_permeabile_min',
      base: 'fondiaria',
      direction: newFormula === 'superficie_permeabile_min' ? 'min' : 'max',
      category:
        newFormula === 'sl_max'
          ? 'superficie'
          : newFormula === 'volume_max'
            ? 'volume'
            : 'geometrico',
      normSource: '',
      article: '',
      notes: '',
      sourceVerification: 'da_verificare',
      origin: 'inserito',
      active: true,
    }
    onChange([...parameters, parameter])
    setAddOpen(false)
    setNewName('')
    setError(null)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">{t('project.parametersSection.title')}</h2>
          <p className="max-w-3xl text-sm text-muted-foreground">
            {t('project.parametersSection.subtitle')}
          </p>
        </div>
        <Button onClick={() => setAddOpen(true)} data-testid="aggiungi-parametro">
          {t('project.parametersSection.addParameter')}
        </Button>
      </div>

      <div className="space-y-4">
        {parameters.map((parameter) => (
          <ParameterCard
            key={parameter.id}
            parameter={parameter}
            canDelete={parameters.length > 0}
            onChange={(updated) =>
              onChange(parameters.map((p) => (p.id === updated.id ? updated : p)))
            }
            onDelete={() => onChange(parameters.filter((p) => p.id !== parameter.id))}
          />
        ))}
      </div>

      <Dialog
        open={addOpen}
        onClose={() => {
          setAddOpen(false)
          setError(null)
        }}
        title={t('project.parametersSection.addParameter')}
        footer={
          <>
            <Button variant="outline" onClick={() => setAddOpen(false)}>
              {t('projects.cancel')}
            </Button>
            <Button onClick={addParameter} data-testid="conferma-parametro">
              {t('projects.save')}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="new-parameter-name">{t('project.parametersSection.name')}</Label>
            <Input
              id="new-parameter-name"
              value={newName}
              onChange={(e) => {
                setNewName(e.target.value)
                setError(null)
              }}
              aria-invalid={error ? true : undefined}
              autoFocus
            />
            <FieldError>{error}</FieldError>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="new-parameter-formula">{t('project.parametersSection.formula')}</Label>
            <Select
              id="new-parameter-formula"
              value={newFormula}
              onChange={(e) => setNewFormula(e.target.value as FormulaId)}
            >
              {ADDABLE_FORMULAS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label} — {FORMULAS[f.id].expression}
                </option>
              ))}
            </Select>
          </div>
        </div>
      </Dialog>
    </div>
  )
}
