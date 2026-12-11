# DECISIONS.md — UrbanCheck

Registro delle decisioni di progetto. Ogni voce: decisione, motivo, alternativa scartata.

## 1. UrbanCheck come app separata in `urbancheck/`

**Decisione**: il repo `therealmussi/Urbanussi` è un multi-app repo; UrbanCheck vive
nella cartella `urbancheck/` con package.json proprio, accanto a
`calcoli-urbanistici-app/` che non viene toccata.

**Motivo**: la richiesta era "inseriscilo nel repo Urbanussi"; `calcoli-urbanistici-app`
ha già una sua specifica (SPEC_PROGETTO.md) con funzioni fuori scope per UrbanCheck
(DXF, AI, Excel, nessun concetto di progetto/dashboard). Mescolare le due specifiche
avrebbe violato entrambe.

**Alternativa scartata**: estendere `calcoli-urbanistici-app` (rotture per l'app
esistente) o sovrascriverla.

## 2. Prompt utente come specifica autorevole

**Decisione**: `docs/SPEC.md` non esisteva né nel repo né nel workspace; si procede con
il prompt utente come specifica di Fase 1. `SPEC_PROGETTO.md` dell'altra app **non** è
la specifica di UrbanCheck.

**Motivo**: il prompt dichiara se stesso prevalente in caso di conflitto e definisce
ambito, stack, regole del motore e criteri di accettazione in modo completo.

**Alternativa scartata**: fermarsi in attesa di un `docs/SPEC.md` (fatto alla prima
richiesta; l'utente ha risposto indicando il repo, autorizzando a procedere).

## 3. Modello multi-scenario fin da subito nel dominio

**Decisione**: `Project → Scenario[] → Analysis[]`. La UI di Fase 1 espone un solo
scenario per lotto (creato automaticamente col progetto, denominato "Scenario base"),
ma il modello dati, la persistenza e il motore sono già per-scenario.

**Motivo**: la richiesta esplicita è "un modello dati che permetta di aggiungere più
scenari per lotto senza riscritture".

**Alternativa scartata**: parametri direttamente sul progetto (richiederebbe una
migrazione per gli scenari).

## 4. Parametri come elenco configurabile, non come schema rigido

**Decisione**: i parametri urbanistici sono un array di `ParameterDefinition` con
`formulaId` che referenzia le formule del motore (catalogo chiuso in
`src/engine/formulas.ts`), non campi fissi dello schema.

**Motivo**: la Fase 1 richiede parametri "configurabili e personalizzabili"; le formule
restano comunque centralizzate e versionate nel motore.

**Alternativa scartata**: formule libere definite dall'utente (non verificabili, in
contrasto con "formule esplicite, centralizzate e versionate").

## 5. Parametri di Fase 1

**Decisione**: cinque regole di calcolo attive: SL max fondiaria, SL max territoriale,
Volume max (fondiario o territoriale), Superficie coperta max, Superficie permeabile
min. Grandezze di base: superficie fondiaria, superficie territoriale.

**Motivo**: sono le formule elencate nel prompt. Categoria di appartenenza:
`superficie` (i due limiti SL), `volume`, `geometrico` (copertura e permeabilità).
Il parametro limitante di SL si determina solo tra i due limiti SL (omogenei).

**Nota**: la scelta fondiario vs territoriale per il volume è un campo `base` del
parametro (`fondiario | territoriale`).

## 6. Persistenza IndexedDB con `idb`, repository in-memory per i test

**Decisione**: interfacce `ProjectRepository` / `AnalysisRepository` in
`src/persistence/types.ts`; implementazione IndexedDB con la libreria `idb` e
implementazione in-memory usata dai test unitari.

**Motivo**: richiesto dal prompt; la libreria `idb` è un sottile wrapper (< 1 KB) che
elimina il codice boilerplate di eventi, riducendo il rischio di bug.

**Alternativa scartata**: localStorage (limiti di quota, nessuna struttura) o Supabase
subito (fuori fase).

## 7. PDF con jsPDF, generazione interamente lato client

**Decisione**: report PDF generato con jsPDF (layout disegnato via API, tabella
parametri/verifiche composta a mano), download immediato.

**Motivo**: richiesto "PDF generato lato client"; jsPDF non richiede browser headless
né backend, funziona offline e rende deterministico il test e2e (evento download).

**Alternativa scartata**: `window.print()` con CSS `@media print` (dipende dal
dialogo di stampa del browser, non verificabile in e2e) o pdfmake (bundle più pesante,
font custom non necessari).

## 8. shadcn-style componenti scritti a mano

**Decisione**: componenti UI in `src/components/ui` (Button, Card, Input, Select,
Dialog, Badge, ecc.) nello stile shadcn/ui (Radix-free dove possibile, `cn` con
clsx + tailwind-merge), senza usare la CLI shadcn.

**Motivo**: la CLI richiede configurazione interattiva e un registry remoto; componenti
 proprietari mantengono il bundle minimo e il controllo completo.

**Alternativa scartata**: dipendenze Radix complete (più peso, non necessarie per
Fase 1).

## 9. i18n minimalista proprietario

**Decisione**: dizionario tipizzato in `src/i18n/it.ts` con funzione `t(key, vars)`.
Nessuna libreria i18n.

**Motivo**: solo italiano in Fase 1; un dizionario tipizzato dà già completamento e
controllo delle chiavi, e la sostituzione con i18next in futuro è meccanica.

**Alternativa scartata**: i18next/react-i18next (dipendenza non necessaria per una
lingua).

## 10. Formattazione numeri

**Decisione**: `Intl.NumberFormat('it-IT')` in visualizzazione; input accetta sia
punto che virgola decimale (normalizzazione a punto prima del parse Zod). Nessun
arrotondamento nel dominio o nel motore.

**Motivo**: requisito esplicito del prompt.

## 11. Stato "Non applicabile" vs "Non calcolabile"

**Decisione**: `non_applicabile` quando il parametro è disattivato dall'utente;
`non_calcolabile` quando attivo ma il calcolo del limite manca per dati di base
assenti (il risultato indica quale dato manca). Nella UI entrambi non producono
verifica; solo `conforme` / `non_conforme` / `da_verificare` riguardano il valore di
progetto.

**Motivo**: il prompt distingue i due casi; tenerli separati evita di mostrare
"verifica impossibile" come se fosse una scelta dell'utente.
