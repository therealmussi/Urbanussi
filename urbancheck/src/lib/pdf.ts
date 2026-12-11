import { jsPDF } from 'jspdf'
import { FORMULAS } from '@/engine/formulas'
import { it as messages } from '@/i18n/it'
import type { AnalysisSnapshot } from '@/domain/types'

const numberFormatter = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 2 })
const percentFormatter = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 1 })
const dateFormatter = new Intl.DateTimeFormat('it-IT', { dateStyle: 'long', timeStyle: 'short' })

function n(value: number | null): string {
  return value === null ? '—' : numberFormatter.format(value)
}

function pct(value: number | null): string {
  return value === null ? '—' : `${percentFormatter.format(value)}%`
}

const PAGE_WIDTH = 210
const PAGE_HEIGHT = 297
const MARGIN = 15
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2

const STATUS_LABEL: Record<string, string> = {
  conforme: 'CONFORME',
  da_verificare: 'DA VERIFICARE',
  non_conforme: 'NON CONFORME',
  non_applicabile: 'NON APPLICABILE',
  non_calcolabile: 'NON CALCOLABILE',
}

function unitLabel(unit: string): string {
  return unit === 'm2' ? 'm²' : unit === 'm3' ? 'm³' : unit
}

class ReportLayout {
  doc: jsPDF
  y = MARGIN

  constructor() {
    this.doc = new jsPDF({ unit: 'mm', format: 'a4' })
  }

  ensureSpace(height: number) {
    if (this.y + height > PAGE_HEIGHT - MARGIN) {
      this.doc.addPage()
      this.y = MARGIN
    }
  }

  text(text: string, size: number, style: 'normal' | 'bold' | 'italic', options: { gap?: number } = {}) {
    const lineHeight = size * 0.3527 * 1.4
    const lines = this.doc.splitTextToSize(text, CONTENT_WIDTH)
    this.ensureSpace(lines.length * lineHeight + (options.gap ?? 0))
    this.doc.setFont('helvetica', style)
    this.doc.setFontSize(size)
    for (const line of lines) {
      this.doc.text(line, MARGIN, this.y)
      this.y += lineHeight
    }
    this.y += options.gap ?? 0
  }

  keyValue(key: string, value: string) {
    const lineHeight = 4.5
    this.ensureSpace(lineHeight)
    this.doc.setFont('helvetica', 'normal')
    this.doc.setFontSize(9)
    this.doc.setTextColor(90)
    this.doc.text(key, MARGIN, this.y)
    this.doc.setTextColor(0)
    this.doc.setFont('helvetica', 'bold')
    this.doc.text(value, MARGIN + 55, this.y)
    this.y += lineHeight
  }

  sectionTitle(title: string) {
    this.y += 4
    this.ensureSpace(10)
    this.doc.setFont('helvetica', 'bold')
    this.doc.setFontSize(12)
    this.doc.text(title, MARGIN, this.y)
    this.y += 2
    this.doc.setDrawColor(200)
    this.doc.line(MARGIN, this.y, PAGE_WIDTH - MARGIN, this.y)
    this.y += 4
  }

  table(headers: string[], widths: number[], rows: string[][]) {
    const rowHeight = 6
    this.doc.setFontSize(8)

    const drawHeader = () => {
      this.ensureSpace(rowHeight * 2)
      this.doc.setFillColor(240, 243, 248)
      this.doc.rect(MARGIN, this.y - 4, CONTENT_WIDTH, rowHeight, 'F')
      this.doc.setFont('helvetica', 'bold')
      let x = MARGIN + 1
      headers.forEach((header, i) => {
        this.doc.text(header, x, this.y)
        x += widths[i]
      })
      this.y += rowHeight
    }

    drawHeader()
    this.doc.setFont('helvetica', 'normal')

    for (const row of rows) {
      const cellLines: string[][] = row.map((cell, i) =>
        this.doc.splitTextToSize(cell, widths[i] - 2) as string[],
      )
      const maxLines = Math.max(...cellLines.map((l) => l.length))
      const height = rowHeight * maxLines
      if (this.y + height > PAGE_HEIGHT - MARGIN) {
        this.doc.addPage()
        this.y = MARGIN
        drawHeader()
        this.doc.setFont('helvetica', 'normal')
      }
      let x = MARGIN + 1
      cellLines.forEach((lines, i) => {
        lines.forEach((line, j) => {
          this.doc.text(line, x, this.y + j * rowHeight)
        })
        x += widths[i]
      })
      this.y += height
      this.doc.setDrawColor(230)
      this.doc.line(MARGIN, this.y - 4, PAGE_WIDTH - MARGIN, this.y - 4)
    }
    this.y += 3
  }
}

/**
 * Genera e scarica il report PDF a partire da uno snapshot di analisi.
 * Il PDF include la dichiarazione: è un'analisi preliminare basata sui dati
 * inseriti dall'utente, non una certificazione urbanistica né un'attestazione
 * di conformità edilizia.
 */
export function generateReportPdf(snapshot: AnalysisSnapshot): void {
  const layout = new ReportLayout()
  const doc = layout.doc
  const { lot, parameters, projectValues } = snapshot.inputs

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(18)
  doc.text(messages.app.name, MARGIN, layout.y + 2)
  layout.y += 10
  layout.text(messages.report.title, 13, 'bold', { gap: 2 })
  layout.text(
    `${lot.nome}${lot.comune ? ` — ${lot.comune}` : ''}${lot.provincia ? ` (${lot.provincia})` : ''}`,
    10,
    'normal',
    { gap: 4 },
  )

  layout.sectionTitle(messages.report.lotIdentification)
  layout.keyValue('Nome lotto', lot.nome)
  if (lot.comune) layout.keyValue('Comune', lot.comune)
  if (lot.provincia) layout.keyValue('Provincia', lot.provincia)
  if (lot.indirizzo) layout.keyValue('Indirizzo', lot.indirizzo)
  if (lot.foglioParticella) layout.keyValue('Foglio / particella', lot.foglioParticella)
  if (lot.zona) layout.keyValue('Zona (PRG / NTA)', lot.zona)

  layout.sectionTitle(messages.report.surfaces)
  layout.keyValue('Superficie fondiaria (Sf)', `${n(lot.superficieFondiaria)} m²`)
  layout.keyValue('Superficie territoriale (St)', `${n(lot.superficieTerritoriale)} m²`)
  layout.keyValue('SL di progetto', `${n(projectValues.slProgetto)} m²`)
  layout.keyValue('Volume di progetto', `${n(projectValues.volumeProgetto)} m³`)
  layout.keyValue('Superficie coperta di progetto', `${n(projectValues.superficieCopertaProgetto)} m²`)
  layout.keyValue('Superficie permeabile di progetto', `${n(projectValues.superficiePermeabileProgetto)} m²`)

  layout.sectionTitle(messages.report.parametersAndSources)
  layout.table(
    ['Parametro', 'Valore', 'Formula', 'Fonte', 'Articolo', 'Verifica fonte'],
    [40, 22, 52, 38, 22, 21],
    parameters.map((p) => [
      p.name,
      p.coefficient === null
        ? '—'
        : `${numberFormatter.format(p.coefficient)}${p.coefficientIsPercent ? '%' : ''}`,
      FORMULAS[p.formulaId].expression,
      p.normSource || '—',
      p.article || '—',
      STATUS_LABEL_SNAPSHOT_SOURCE[p.sourceVerification] ?? p.sourceVerification,
    ]),
  )

  layout.sectionTitle(messages.report.results)
  layout.table(
    ['Parametro', 'Limite', 'Formula applicata', 'Progetto', 'Margine', 'Utilizzo', 'Stato'],
    [36, 20, 38, 22, 22, 18, 19],
    snapshot.results.checks.map((check) => [
      check.parameterName,
      check.limit === null ? '—' : `${n(check.limit)} ${unitLabel(check.unit)}`,
      check.limitFormulaText ?? '—',
      check.projectValue === null ? '—' : `${n(check.projectValue)} ${unitLabel(check.unit)}`,
      check.margin === null ? '—' : `${n(check.margin)} ${unitLabel(check.unit)}`,
      pct(check.utilizationPercent),
      STATUS_LABEL[check.status] ?? check.status,
    ]),
  )

  layout.sectionTitle(messages.report.mainLimits)
  if (snapshot.results.limitingByCategory.length === 0) {
    layout.text('Nessun vincolo calcolabile.', 9, 'normal')
  } else {
    for (const limiting of snapshot.results.limitingByCategory) {
      const parameterName = limiting.parameterId
        ? snapshot.inputs.parameters.find((p) => p.id === limiting.parameterId)?.name ?? '—'
        : '—'
      const kind = limiting.isComparison
        ? 'confronto tra vincoli omogenei'
        : 'unico vincolo della categoria'
      layout.text(
        `${limiting.category}: ${parameterName} (${kind}) — utilizzo ${pct(limiting.utilizationPercent)}`,
        9,
        'normal',
      )
    }
  }

  if (snapshot.results.incompatibilities.length > 0) {
    layout.sectionTitle('Incompatibilità segnalate')
    for (const incompatibility of snapshot.results.incompatibilities) {
      layout.text(`• ${incompatibility.message}`, 9, 'normal', { gap: 1 })
    }
  }

  if (lot.note.trim() !== '') {
    layout.sectionTitle(messages.report.notes)
    layout.text(lot.note, 9, 'normal')
  }

  layout.sectionTitle('Informazioni documento')
  layout.keyValue(messages.report.generationDate, dateFormatter.format(new Date(snapshot.createdAt)))
  layout.keyValue(messages.report.parametersVersion, snapshot.parametersVersion)
  layout.keyValue(messages.report.engineVersion, snapshot.engineVersion)

  layout.ensureSpace(20)
  layout.y += 2
  doc.setFillColor(245, 246, 250)
  const boxStart = layout.y - 4
  const disclaimerLines = doc.splitTextToSize(messages.report.disclaimer, CONTENT_WIDTH - 6)
  const boxHeight = disclaimerLines.length * 4.5 + 6
  doc.rect(MARGIN, boxStart, CONTENT_WIDTH, boxHeight, 'F')
  doc.setFont('helvetica', 'bolditalic')
  doc.setFontSize(9)
  doc.setTextColor(60)
  disclaimerLines.forEach((line: string, i: number) => {
    doc.text(line, MARGIN + 3, boxStart + 6 + i * 4.5)
  })
  doc.setTextColor(0)

  const fileName = `urbancheck-${snapshot.name.replace(/[^\p{L}\p{N}]+/gu, '-').toLowerCase()}.pdf`
  doc.save(fileName)
}

const STATUS_LABEL_SNAPSHOT_SOURCE: Record<string, string> = {
  da_verificare: 'Da verificare',
  verificata: 'Verificata',
  non_verificabile: 'Non verificabile',
}
