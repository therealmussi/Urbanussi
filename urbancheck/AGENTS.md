# AGENTS.md — UrbanCheck

Linee guida per chi lavora su questa codebase (umani o agenti).

## Ambito

UrbanCheck è una web app per la verifica preliminare delle potenzialità urbanistiche
ed edificatorie di un lotto (mercato iniziale: Italia). Payoff: "Understand the
potential of every parcel."

**Fase 1 soltanto**: dashboard, CRUD progetti, inserimento manuale dati lotto,
parametri configurabili, motore di calcolo, verifiche, limiti principali,
dashboard risultati, salvataggio analisi, report PDF.

**Escluso** (non implementare senza nuova decisione): mappe, import GIS/DXF,
comparazione scenari in UI, AI, autenticazione, pagamenti, Excel.

## Stack

- React 18 + TypeScript (strict) + Vite
- Tailwind CSS, componenti shadcn-style in `src/components/ui`
- Zod per la validazione di tutto l'input
- Vitest (unit), Playwright (un test e2e)
- IndexedDB (`idb`) dietro interfacce repository (`src/persistence`)
- jsPDF per il report lato client
- i18n: tutti i testi UI in `src/i18n/it.ts`, mai stringhe hardcoded nei componenti

## Comandi

```bash
npm install
npm run dev        # sviluppo
npm test           # test unitari (vitest run)
npm run lint       # eslint
npm run typecheck  # tsc --noEmit
npm run build      # tsc -b && vite build
npx playwright test  # test e2e (richiede browser installato)
```

## Regole del motore di calcolo (`src/engine`)

1. Modulo TypeScript **puro**: nessuna dipendenza da React, dal DB o dal DOM.
2. Calcoli **deterministici**; formule centralizzate in `formulas.ts`;
   `ENGINE_VERSION` incrementata a ogni cambiamento di formule o semantica.
3. **Nessun arrotondamento intermedio**: si arrotonda solo in visualizzazione
   (`src/lib/format.ts`). Input accetta la virgola decimale italiana.
4. **Un valore mancante non è mai zero**: il risultato è "non calcolabile" con
   indicazione del dato mancante. Zero esplicito e negativi sono valori validi
   da validare separatamente.
5. Un parametro disattivato è **Non applicabile**.
6. Non confrontare né sommare grandezze con unità diverse: i vincoli vivono in
   categorie omogenee (`superficie`, `volume`, `geometrico`, `dimensionale`,
   `funzionale`). Il parametro limitante si determina **solo tra vincoli
   omogenei**; con un solo vincolo si dichiara senza presentarla come confronto.
7. Non convertire volume in SL, non stimare SL da copertura × piani.
8. Segnalare le incompatibilità (es. copertura + permeabilità > 100%) precisando
   che la verifica dipende dalle definizioni locali.
9. Direzione del vincolo esplicita: `max` o `min`. Il margine e la percentuale di
   utilizzo dipendono dalla direzione.
10. Stati verifica: `conforme | da_verificare | non_conforme | non_applicabile`.
    Senza valore di progetto lo stato è `da_verificare`. Mai dichiarare un
    intervento "fattibile".
11. Ogni analisi salvata è uno **snapshot immutabile** di parametri, risultati,
    formule e versione del motore.

## Convenzioni

- Italiano per UI e testi; inglese per identificatori di codice.
- Nessun pulsante finto, dato simulato o TODO nelle funzionalità di Fase 1.
- Validazione Zod su ogni input utente e su ogni lettura dalla persistenza.
- Le decisioni si annotano in `DECISIONS.md`.
- Test: una suite per ogni formula del motore, inclusi valori mancanti, zero
  esplicito, negativi e decimali.
