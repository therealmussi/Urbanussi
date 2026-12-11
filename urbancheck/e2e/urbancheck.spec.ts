import { expect, test } from '@playwright/test'

test('crea progetto → inserisci dati → risultati → salva → ricarica → esporta PDF', async ({
  page,
}) => {
  await page.goto('/')

  // Creazione progetto dalla dashboard
  await page.getByTestId('dashboard-nuova-analisi').click()
  await page.getByTestId('nuovo-progetto-nome').fill('Lotto via Prova')
  await page.getByTestId('crea-progetto').click()
  await expect(page.getByRole('heading', { name: 'Lotto via Prova' })).toBeVisible()

  // Dati del lotto
  await page.getByTestId('lotto-comune').fill('Milano')
  await page.getByTestId('lotto-zona').fill('Zona B2')
  await page.getByTestId('lotto-sf').fill('1200')
  await page.getByTestId('progetto-sl').fill('800')
  await page.getByTestId('progetto-sc').fill('300')
  await page.getByTestId('progetto-sp').fill('360')

  // Parametri: indice fondiario 0,80 (virgola decimale), copertura 30%, permeabilità 30%
  await page.getByRole('tab', { name: 'Parametri' }).click()
  await page
    .getByTestId('param-sl-max-fondiaria-coefficient')
    .fill('0,80')
  await page
    .getByTestId('param-superficie-coperta-max-coefficient')
    .fill('30')
  await page
    .getByTestId('param-superficie-permeabile-min-coefficient')
    .fill('30')

  // Risultati: criterio di accettazione SL max 960 m², Sc max 360 m²
  await page.getByRole('tab', { name: 'Risultati' }).click()
  const slRow = page.getByTestId('verifica-param-sl-max-fondiaria')
  await expect(slRow).toContainText('960')
  await expect(slRow).toContainText('800')
  await expect(page.getByTestId('status-conforme').first()).toBeVisible()

  const scRow = page.getByTestId('verifica-param-superficie-coperta-max')
  await expect(scRow).toContainText('360')

  // Vincolo principale di superficie dichiarato
  await expect(page.getByTestId('limitante-superficie')).toBeVisible()

  // Salvataggio analisi
  await page.getByTestId('salva-analisi').click()
  await page.getByTestId('conferma-salva-analisi').click()
  await expect(page.getByTestId('analisi-salvata-ok')).toBeVisible()

  // Ricarica: l'analisi salvata è nell'elenco (persistenza IndexedDB)
  await page.reload()
  await page.getByRole('tab', { name: 'Analisi salvate' }).click()
  await expect(page.getByText('Analisi salvate', { exact: false }).first()).toBeVisible()
  await expect(page.locator('table, p').first()).toBeVisible()
  const analysisCard = page.locator('p.font-medium', { hasText: 'Analisi' }).first()
  await expect(analysisCard).toBeVisible()

  // Esportazione PDF
  const downloadPromise = page.waitForEvent('download')
  await page.locator('[data-testid^="esporta-pdf-"]').first().click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toMatch(/^urbancheck-.*\.pdf$/)
})
