# UrbanCheck

Web app per la **verifica preliminare delle potenzialità urbanistiche ed edificatorie
di un lotto** (mercato iniziale: Italia).
Payoff: *"Understand the potential of every parcel."*

## Funzionalità (Fase 1)

- **Dashboard**: progetti recenti, numero di analisi salvate, ultimi report, pulsante
  "Nuova analisi urbanistica".
- **Progetti**: creazione, modifica, duplicazione, archiviazione ed eliminazione.
- **Inserimento manuale dei dati del lotto**: identificazione, localizzazione, superfici
  (fondiaria e territoriale), valori di progetto. Accetta la virgola decimale italiana.
- **Parametri urbanistici configurabili**: nome, valore, unità, formula, fonte normativa,
  articolo, note, stato di verifica della fonte, origine (inserito/importato/derivato),
  attivo sì/no. Aggiunta ed eliminazione di parametri personalizzati.
- **Motore di calcolo puro** (`src/engine`), deterministico, formule centralizzate e
  versionate (`ENGINE_VERSION`):
  - SL max = superficie fondiaria × indice fondiario
  - SL max = superficie territoriale × indice territoriale
  - Volume max = superficie × indice volumetrico (fondiario o territoriale)
  - Superficie coperta max = superficie fondiaria × rapporto di copertura
  - Superficie permeabile min = superficie fondiaria × percentuale di permeabilità
- **Verifiche per parametro**: limite, valore di progetto, margine residuo, percentuale
  di utilizzo, superamento, direzione del vincolo (massimo/minimo). Stati:
  Conforme, Da verificare, Non conforme, Non applicabile (più "Non calcolabile" quando
  manca un dato di base: un valore mancante non è mai zero).
- **Vincoli principali**: determinati solo tra vincoli omogenei (stessa categoria,
  unità e direzione); con un solo vincolo viene dichiarato senza confronto.
- **Incompatibilità segnalate** (es. copertura + permeabilità oltre il 100%), con
  riserva esplicita sulle definizioni locali.
- **Analisi salvate**: ogni analisi è uno snapshot immutabile di dati, parametri,
  formule e versione del motore; consultabile, ripristinabile nel progetto.
- **Report PDF** lato client con identificazione del lotto, superfici, parametri e
  fonti, risultati con formule, vincoli principali, note, versioni e data di generazione,
  incluso il disclaimer: *è un'analisi preliminare basata sui dati inseriti dall'utente,
  non una certificazione urbanistica né un'attestazione di conformità edilizia*.

Il modello dati prevede già **più scenari per lotto** (`Project → Scenario[] → Analysis`);
la UI della Fase 1 ne espone uno.

## Stack

React 18 · TypeScript strict · Vite · Tailwind CSS · componenti shadcn-style ·
Zod · Vitest · Playwright · IndexedDB (`idb`) dietro interfacce repository · jsPDF.

## Comandi

```bash
npm install
npm run dev        # sviluppo
npm test           # test unitari (motore + persistenza)
npm run lint       # eslint
npm run typecheck  # tsc --noEmit
npm run build      # build di produzione
npm run e2e        # test end-to-end (richiede `npx playwright install chromium`)
```

## Struttura

```
src/
  engine/      motore di calcolo puro (formule, verifiche, versioni) + test
  domain/      tipi e schemi Zod (progetti, scenari, snapshot, parametri)
  persistence/ repository IndexedDB + in-memory (stessa interfaccia)
  components/  UI: layout, tab del progetto, componenti base stile shadcn
  pages/       Dashboard, Progetti, Dettaglio progetto
  i18n/        testi in italiano
  lib/         formattazione, PDF, utility
e2e/           test end-to-end Playwright
```

## Avvertenza

UrbanCheck produce un'**analisi preliminare** basata esclusivamente sui dati inseriti
dall'utente. Non è una certificazione urbanistica né un'attestazione di conformità
edilizia: ogni verifica va confermata sugli strumenti urbanistici vigenti del comune
competente.

Vedi anche [AGENTS.md](./AGENTS.md) (convenzioni e regole del motore) e
[DECISIONS.md](./DECISIONS.md) (registro delle decisioni di progetto).
