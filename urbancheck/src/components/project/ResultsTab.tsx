import { useMemo, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input, Label, FieldError } from '@/components/ui/input'
import { Dialog } from '@/components/ui/dialog'
import { StatusBadge } from '@/components/ui/badge'
import { Expandable, PageHeader } from '@/components/ui/misc'
import { computeScenario, type EngineInput } from '@/engine/engine'
import { FORMULAS } from '@/engine/formulas'
import { saveAnalysisSnapshot } from '@/app/services'
import { generateReportPdf } from '@/lib/pdf'
import { useRepos } from '@/hooks/useRepos'
import { t } from '@/i18n/it'
import { formatPercent, formatQuantity } from '@/lib/format'
import type { AnalysisSnapshot, Project, Scenario, ScenarioResult } from '@/domain/types'

function LimitingSummary({ results, scenario }: { results: ScenarioResult; scenario: Scenario }) {
  const parameterName = (id: string | null) =>
    id ? scenario.parameters.find((p) => p.id === id)?.name ?? '—' : '—'

  return (
    <section aria-label={t('project.resultsSection.limitingTitle')}>
      <h2 className="mb-3 text-lg font-semibold">{t('project.resultsSection.limitingTitle')}</h2>
      {results.limitingByCategory.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t('project.resultsSection.limitingNone')}</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {results.limitingByCategory.map((limiting) => (
            <Card key={limiting.category} data-testid={`limitante-${limiting.category}`}>
              <CardHeader className="pb-2">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {t(`project.parametersSection.category_${limiting.category}`)}
                </p>
                <CardTitle className="font-mono text-lg">{parameterName(limiting.parameterId)}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1 text-sm">
                {limiting.parameterId === null ? (
                  <p className="text-muted-foreground">{t('project.resultsSection.limitingNone')}</p>
                ) : (
                  <>
                    <p className="text-xs text-muted-foreground">
                      {limiting.isComparison
                        ? t('project.resultsSection.limitingComparison')
                        : t('project.resultsSection.limitingSingle')}
                    </p>
                    <p className="font-mono text-sm">
                      {t('project.resultsSection.columnUtilization')}:{' '}
                      {limiting.utilizationPercent === null
                        ? '—'
                        : formatPercent(limiting.utilizationPercent)}
                    </p>
                  </>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </section>
  )
}

function Incompatibilities({ results }: { results: ScenarioResult }) {
  if (results.incompatibilities.length === 0) return null
  return (
    <div
      role="alert"
      className="space-y-2 rounded-lg border border-amber-300 bg-amber-50 p-4"
      data-testid="incompatibilita"
    >
      <h2 className="text-sm font-semibold text-amber-900">
        {t('project.resultsSection.incompatibilitiesTitle')}
      </h2>
      {results.incompatibilities.map((incompatibility) => (
        <p key={incompatibility.code} className="text-sm text-amber-900">
          {incompatibility.message}
        </p>
      ))}
    </div>
  )
}

function CheckRow({
  check,
  scenario,
}: {
  check: ScenarioResult['checks'][number]
  scenario: Scenario
}) {
  const parameter = scenario.parameters.find((p) => p.id === check.parameterId)

  return (
    <>
      <tr className="border-t border-border align-top" data-testid={`verifica-${check.parameterId}`}>
        <td className="px-4 py-3 font-medium">{check.parameterName}</td>
        <td className="px-4 py-3 font-mono tabular-nums">
          {formatQuantity(check.limit, check.unit)}
        </td>
        <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
          {check.limitFormulaText ?? '—'}
        </td>
        <td className="px-4 py-3 font-mono tabular-nums">
          {formatQuantity(check.projectValue, check.unit)}
        </td>
        <td className={`px-4 py-3 font-mono tabular-nums ${check.exceeded ? 'text-destructive' : ''}`}>
          {formatQuantity(check.margin, check.unit)}
        </td>
        <td className="px-4 py-3 font-mono tabular-nums">
          {check.utilizationPercent === null ? '—' : formatPercent(check.utilizationPercent)}
        </td>
        <td className="px-4 py-3">
          <StatusBadge status={check.status} />
        </td>
        <td className="px-4 py-3">
          <Expandable summary={t('project.resultsSection.expandDetails')} testId={`dettagli-${check.parameterId}`}>
            <p>
              <strong>{t('project.parametersSection.formula')}:</strong>{' '}
              {FORMULAS[check.formulaId].expression}
            </p>
            {parameter ? (
              <>
                <p>
                  <strong>{t('project.parametersSection.normSource')}:</strong>{' '}
                  {parameter.normSource === '' ? '—' : parameter.normSource}
                  {parameter.article === '' ? '' : `, ${parameter.article}`}
                </p>
                <p>
                  <strong>{t('project.parametersSection.sourceVerification')}:</strong>{' '}
                  {t(`project.parametersSection.source_${parameter.sourceVerification}`)}
                </p>
                <p>
                  <strong>{t('project.parametersSection.origin')}:</strong>{' '}
                  {t(`project.parametersSection.origin_${parameter.origin}`)}
                </p>
                {parameter.notes === '' ? null : (
                  <p>
                    <strong>{t('project.parametersSection.notes')}:</strong> {parameter.notes}
                  </p>
                )}
              </>
            ) : null}
            {check.missingData.length > 0 ? (
              <p className="text-amber-800">
                <strong>{t('project.resultsSection.missingData')}:</strong> {check.missingData.join(', ')}
              </p>
            ) : null}
            {check.invalidData.length > 0 ? (
              <p className="text-destructive">
                <strong>{t('project.resultsSection.invalidData')}:</strong> {check.invalidData.join(', ')}
              </p>
            ) : null}
          </Expandable>
        </td>
      </tr>
    </>
  )
}

export function ResultsTab({
  project,
  scenario,
  onAnalysisSaved,
}: {
  project: Project
  scenario: Scenario
  onAnalysisSaved: () => void
}) {
  const repos = useRepos()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [analysisName, setAnalysisName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [lastSaved, setLastSaved] = useState<AnalysisSnapshot | null>(null)

  const engineInput = useMemo<EngineInput>(
    () => ({
      areas: {
        superficieFondiaria: scenario.lot.superficieFondiaria,
        superficieTerritoriale: scenario.lot.superficieTerritoriale,
      },
      parameters: scenario.parameters,
      projectValues: scenario.projectValues,
    }),
    [scenario],
  )

  const results = useMemo(() => computeScenario(engineInput), [engineInput])

  const openSaveDialog = () => {
    if (project.name.trim() === '' || scenario.lot.nome.trim() === '') {
      setError(t('project.resultsSection.projectNameRequired'))
      return
    }
    setError(null)
    setAnalysisName(`Analisi ${new Intl.DateTimeFormat('it-IT', { dateStyle: 'short', timeStyle: 'short' }).format(new Date())}`)
    setDialogOpen(true)
  }

  const handleSave = async () => {
    if (analysisName.trim() === '') {
      setError(t('project.resultsSection.projectNameRequired'))
      return
    }
    setSaving(true)
    try {
      const snapshot = await saveAnalysisSnapshot(
        repos,
        project,
        scenario,
        results,
        analysisName.trim(),
      )
      setLastSaved(snapshot)
      setDialogOpen(false)
      onAnalysisSaved()
    } catch (err) {
      setError(err instanceof Error ? err.message : t('common.error'))
    } finally {
      setSaving(false)
    }
  }

  const hasAnyCheck = results.checks.length > 0

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('project.resultsSection.title')}
        description={t('project.resultsSection.subtitle')}
        actions={
          <Button onClick={openSaveDialog} data-testid="salva-analisi">
            {t('project.resultsSection.saveAnalysis')}
          </Button>
        }
      />

      {lastSaved ? (
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-green-300 bg-green-50 p-4"
          data-testid="analisi-salvata-ok"
        >
          <p className="text-sm text-green-900">
            {t('project.resultsSection.analysisSaved')}: <strong>{lastSaved.name}</strong>
          </p>
          <Button size="sm" onClick={() => generateReportPdf(lastSaved)} data-testid="esporta-pdf-salvata">
            {t('project.analysesSection.exportPdf')}
          </Button>
        </div>
      ) : null}

      <Incompatibilities results={results} />

      <LimitingSummary results={results} scenario={scenario} />

      {!hasAnyCheck ? (
        <p className="text-sm text-muted-foreground">{t('project.resultsSection.limitingNone')}</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-card">
          <table className="w-full min-w-[52rem] text-sm" data-testid="tabella-verifiche">
            <thead className="bg-muted text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-4 py-2 font-medium">{t('project.resultsSection.columnParameter')}</th>
                <th className="px-4 py-2 font-medium">{t('project.resultsSection.columnLimit')}</th>
                <th className="px-4 py-2 font-medium">{t('project.resultsSection.columnFormula')}</th>
                <th className="px-4 py-2 font-medium">{t('project.resultsSection.columnProject')}</th>
                <th className="px-4 py-2 font-medium">{t('project.resultsSection.columnMargin')}</th>
                <th className="px-4 py-2 font-medium">{t('project.resultsSection.columnUtilization')}</th>
                <th className="px-4 py-2 font-medium">{t('project.resultsSection.columnStatus')}</th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody>
              {results.checks.map((check) => (
                <CheckRow key={check.parameterId} check={check} scenario={scenario} />
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="text-xs text-muted-foreground">{t('project.resultsSection.noProjectValues')}</p>

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title={t('project.resultsSection.saveAnalysis')}
        footer={
          <>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              {t('projects.cancel')}
            </Button>
            <Button onClick={handleSave} disabled={saving} data-testid="conferma-salva-analisi">
              {t('projects.save')}
            </Button>
          </>
        }
      >
        <div className="space-y-1.5">
          <Label htmlFor="analysis-name">{t('project.resultsSection.analysisName')}</Label>
          <Input
            id="analysis-name"
            value={analysisName}
            onChange={(e) => setAnalysisName(e.target.value)}
            data-testid="nome-analisi"
            autoFocus
          />
          <FieldError>{error}</FieldError>
        </div>
      </Dialog>
    </div>
  )
}
