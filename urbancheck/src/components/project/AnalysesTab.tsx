import { useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ConfirmButton, EmptyState } from '@/components/ui/misc'
import { Dialog } from '@/components/ui/dialog'
import { generateReportPdf } from '@/lib/pdf'
import { snapshotToScenario } from '@/app/services'
import { t } from '@/i18n/it'
import { formatDateTime, formatQuantity, formatPercent } from '@/lib/format'
import { FORMULAS } from '@/engine/formulas'
import type { AnalysisSnapshot, Scenario } from '@/domain/types'

function SnapshotDetail({ snapshot }: { snapshot: AnalysisSnapshot }) {
  const { lot, parameters, projectValues } = snapshot.inputs
  return (
    <div className="space-y-4 text-sm">
      <section>
        <h3 className="mb-2 font-semibold">{t('report.lotIdentification')}</h3>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-1">
          <dt className="text-muted-foreground">{t('project.lotSection.nome')}</dt>
          <dd>{lot.nome}</dd>
          <dt className="text-muted-foreground">{t('project.lotSection.comune')}</dt>
          <dd>{lot.comune || '—'}</dd>
          <dt className="text-muted-foreground">{t('project.lotSection.zona')}</dt>
          <dd>{lot.zona || '—'}</dd>
          <dt className="text-muted-foreground">{t('project.lotSection.superficieFondiaria')}</dt>
          <dd className="font-mono">{formatQuantity(lot.superficieFondiaria, 'm2')}</dd>
          <dt className="text-muted-foreground">{t('project.lotSection.superficieTerritoriale')}</dt>
          <dd className="font-mono">{formatQuantity(lot.superficieTerritoriale, 'm2')}</dd>
        </dl>
      </section>
      <section>
        <h3 className="mb-2 font-semibold">{t('report.parametersAndSources')}</h3>
        <ul className="space-y-1">
          {parameters.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-2">
              <span className="font-medium">{p.name}</span>
              <span className="font-mono text-xs">
                {p.coefficient === null ? '—' : `${p.coefficient}${p.coefficientIsPercent ? '%' : ''}`}
              </span>
              <Badge variant="muted">{p.normSource || '—'}</Badge>
              <Badge variant="muted">{p.article || '—'}</Badge>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h3 className="mb-2 font-semibold">{t('report.checks')}</h3>
        <table className="w-full text-xs">
          <thead className="text-left text-muted-foreground">
            <tr>
              <th className="py-1">{t('project.resultsSection.columnParameter')}</th>
              <th className="py-1">{t('project.resultsSection.columnLimit')}</th>
              <th className="py-1">{t('project.resultsSection.columnProject')}</th>
              <th className="py-1">{t('project.resultsSection.columnUtilization')}</th>
              <th className="py-1">{t('project.resultsSection.columnStatus')}</th>
            </tr>
          </thead>
          <tbody>
            {snapshot.results.checks.map((check) => (
              <tr key={check.parameterId} className="border-t border-border">
                <td className="py-1 font-medium">{check.parameterName}</td>
                <td className="py-1 font-mono">
                  {formatQuantity(check.limit, check.unit)}
                  {check.limitFormulaText ? (
                    <span className="ml-1 text-muted-foreground">({check.limitFormulaText})</span>
                  ) : null}
                </td>
                <td className="py-1 font-mono">{formatQuantity(check.projectValue, check.unit)}</td>
                <td className="py-1 font-mono">
                  {check.utilizationPercent === null ? '—' : formatPercent(check.utilizationPercent)}
                </td>
                <td className="py-1">{t(`project.resultsSection.status_${check.status}`)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="text-xs text-muted-foreground">
        <p>
          {t('project.analysesSection.engineVersion')}:{' '}
          <span className="font-mono">{snapshot.engineVersion}</span> ·{' '}
          {t('project.analysesSection.parametersVersion')}:{' '}
          <span className="font-mono">{snapshot.parametersVersion}</span>
        </p>
        <p className="mt-1">
          <strong>Valori di progetto:</strong> SL {formatQuantity(projectValues.slProgetto, 'm2')} · Volume{' '}
          {formatQuantity(projectValues.volumeProgetto, 'm3')} · Sc{' '}
          {formatQuantity(projectValues.superficieCopertaProgetto, 'm2')} · Sp{' '}
          {formatQuantity(projectValues.superficiePermeabileProgetto, 'm2')}
        </p>
        <p className="mt-1">Formule: {Object.values(FORMULAS).map((f) => f.expression).join(' · ')}</p>
        <p className="mt-2 italic">{t('report.disclaimer')}</p>
      </section>
    </div>
  )
}

export function AnalysesTab({
  analyses,
  scenario,
  onDelete,
  onRestore,
}: {
  analyses: AnalysisSnapshot[]
  scenario: Scenario
  onDelete: (id: string) => Promise<void>
  onRestore: (scenario: Scenario) => Promise<void>
}) {
  const [viewing, setViewing] = useState<AnalysisSnapshot | null>(null)

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">{t('project.analysesSection.title')}</h2>
        <p className="max-w-3xl text-sm text-muted-foreground">
          {t('project.analysesSection.subtitle')}
        </p>
      </div>

      {analyses.length === 0 ? (
        <EmptyState title={t('project.analysesSection.empty')} />
      ) : (
        <div className="space-y-3">
          {analyses.map((analysis) => (
            <Card key={analysis.id}>
              <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="font-medium">{analysis.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {t('project.analysesSection.createdAt')} {formatDateTime(analysis.createdAt)} ·{' '}
                    {t('project.analysesSection.engineVersion')}{' '}
                    <span className="font-mono">{analysis.engineVersion}</span> ·{' '}
                    {t('project.analysesSection.parametersVersion')}{' '}
                    <span className="font-mono">{analysis.parametersVersion}</span>
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button size="sm" variant="outline" onClick={() => setViewing(analysis)}>
                    {t('project.analysesSection.view')}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => generateReportPdf(analysis)}
                    data-testid={`esporta-pdf-${analysis.id}`}
                  >
                    {t('project.analysesSection.exportPdf')}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      if (window.confirm(t('project.analysesSection.confirmRestore'))) {
                        await onRestore(snapshotToScenario(scenario, analysis))
                      }
                    }}
                  >
                    {t('project.analysesSection.restore')}
                  </Button>
                  <ConfirmButton
                    message={t('project.analysesSection.confirmDelete')}
                    onConfirm={() => onDelete(analysis.id)}
                    label={t('project.analysesSection.delete')}
                    testId={`elimina-analisi-${analysis.id}`}
                  />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog
        open={viewing !== null}
        onClose={() => setViewing(null)}
        title={viewing?.name ?? ''}
        width="max-w-3xl"
        footer={
          <Button variant="outline" onClick={() => setViewing(null)}>
            {t('common.close')}
          </Button>
        }
      >
        {viewing ? <SnapshotDetail snapshot={viewing} /> : null}
      </Dialog>
    </div>
  )
}
