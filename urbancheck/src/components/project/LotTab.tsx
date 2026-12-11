import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input, Label, Textarea } from '@/components/ui/input'
import { NumberField } from './NumberField'
import { t } from '@/i18n/it'
import type { LotData, ProjectValues } from '@/domain/types'

export function LotTab({
  lot,
  projectValues,
  onLotChange,
  onProjectValuesChange,
}: {
  lot: LotData
  projectValues: ProjectValues
  onLotChange: (lot: LotData) => void
  onProjectValuesChange: (values: ProjectValues) => void
}) {
  const set = <K extends keyof LotData>(key: K, value: LotData[K]) =>
    onLotChange({ ...lot, [key]: value })

  const setProjectValue = (key: keyof ProjectValues, value: number | null) =>
    onProjectValuesChange({ ...projectValues, [key]: value })

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{t('project.lotSection.title')}</CardTitle>
          <CardDescription>{t('project.lotSection.requiredHint')}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="lot-nome">{t('project.lotSection.nome')}</Label>
            <Input
              id="lot-nome"
              value={lot.nome}
              onChange={(e) => set('nome', e.target.value)}
              data-testid="lotto-nome"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lot-comune">{t('project.lotSection.comune')}</Label>
            <Input
              id="lot-comune"
              value={lot.comune}
              onChange={(e) => set('comune', e.target.value)}
              data-testid="lotto-comune"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lot-provincia">{t('project.lotSection.provincia')}</Label>
            <Input
              id="lot-provincia"
              value={lot.provincia}
              onChange={(e) => set('provincia', e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lot-indirizzo">{t('project.lotSection.indirizzo')}</Label>
            <Input
              id="lot-indirizzo"
              value={lot.indirizzo}
              onChange={(e) => set('indirizzo', e.target.value)}
              data-testid="lotto-indirizzo"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lot-particella">{t('project.lotSection.foglioParticella')}</Label>
            <Input
              id="lot-particella"
              value={lot.foglioParticella}
              onChange={(e) => set('foglioParticella', e.target.value)}
              data-testid="lotto-particella"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lot-zona">{t('project.lotSection.zona')}</Label>
            <Input
              id="lot-zona"
              value={lot.zona}
              onChange={(e) => set('zona', e.target.value)}
              data-testid="lotto-zona"
            />
          </div>
          <div className="space-y-1.5 md:col-span-2">
            <Label htmlFor="lot-note">{t('project.lotSection.note')}</Label>
            <Textarea
              id="lot-note"
              value={lot.note}
              onChange={(e) => set('note', e.target.value)}
              data-testid="lotto-note"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('project.lotSection.surfaces')}</CardTitle>
          <CardDescription>{t('project.lotSection.requiredHint')}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <NumberField
            id="lot-sf"
            label={t('project.lotSection.superficieFondiaria')}
            value={lot.superficieFondiaria}
            onChange={(v) => set('superficieFondiaria', v)}
            testId="lotto-sf"
          />
          <NumberField
            id="lot-st"
            label={t('project.lotSection.superficieTerritoriale')}
            value={lot.superficieTerritoriale}
            onChange={(v) => set('superficieTerritoriale', v)}
            testId="lotto-st"
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('project.lotSection.projectValuesTitle')}</CardTitle>
          <CardDescription>
{t('project.lotSection.projectValuesDescription')}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <NumberField
            id="pv-sl"
            label={t('project.lotSection.slProgetto')}
            value={projectValues.slProgetto}
            onChange={(v) => setProjectValue('slProgetto', v)}
            testId="progetto-sl"
          />
          <NumberField
            id="pv-volume"
            label={t('project.lotSection.volumeProgetto')}
            value={projectValues.volumeProgetto}
            onChange={(v) => setProjectValue('volumeProgetto', v)}
            testId="progetto-volume"
          />
          <NumberField
            id="pv-sc"
            label={t('project.lotSection.scProgetto')}
            value={projectValues.superficieCopertaProgetto}
            onChange={(v) => setProjectValue('superficieCopertaProgetto', v)}
            testId="progetto-sc"
          />
          <NumberField
            id="pv-sp"
            label={t('project.lotSection.spProgetto')}
            value={projectValues.superficiePermeabileProgetto}
            onChange={(v) => setProjectValue('superficiePermeabileProgetto', v)}
            testId="progetto-sp"
          />
        </CardContent>
      </Card>
    </div>
  )
}
