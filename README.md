# BOSSINI'S EMERGENCY KIT

Landing page mobile-first per il regalo digitale: 30 tappe giornaliere, countdown, accesso con codice, modello 3D, citazione, audio e video.

## Avvio rapido

1. Estrai lo ZIP.
2. Apri `index.html` con un browser per una prima anteprima (per il modello 3D e i moduli ES è preferibile un server locale).
3. Per testare in locale, dalla cartella esegui:
   ```bash
   python -m http.server 8000
   ```
   poi visita `http://localhost:8000`.
4. Pubblica i file su GitHub Pages: repository → Settings → Pages → Deploy from a branch → `main` / root.

## Codice di accesso: attenzione

Il codice presente in `app.js` (`CAMBIA-QUESTO-CODICE`) è **solo dimostrativo**. Un sito statico GitHub Pages non può custodire un segreto: chiunque può ispezionare JavaScript e aggirare un gate puramente client-side. Prima di consegnare il sito come privato, va collegato un backend che verifichi il codice lato server (ad esempio Cloudflare Worker) e protegga anche le API/storage. Non inserire qui il codice definitivo di Tommaso.

## Caricamento dei contenuti

Il pannello `•••` apre la gestione dei 30 giorni. In questa versione iniziale:
- testi, titoli e note sono salvati nel `localStorage` del browser;
- audio e video vengono convertiti in Data URL e salvati localmente: è adatto solo a file piccoli e a una prova sullo stesso dispositivo;
- `EXPORT CONTENT BACKUP` esporta i testi e i riferimenti media salvati.

**Importante:** i contenuti salvati nel browser dell'amministratore non vengono automaticamente sincronizzati sul telefono di Tommaso. Per la versione pubblica definitiva, collega un archivio cloud (Supabase Storage o Cloudflare R2) e un database. Non caricare video pesanti nel localStorage.

## Modello 3D

Sostituisci `assets/player-placeholder.glb` con il modello GLB autorizzato ed esportato. Mantieni lo stesso nome oppure modifica `src` in `index.html`. Il visualizzatore supporta rotazione touch, drag e controlli camera. Su OPPO/Android usa un GLB ottimizzato, idealmente sotto 10–15 MB.

## Date

Il primo sblocco è fissato al 24 dicembre 2026 alle 00:00, fuso Italia (CET). Una tappa viene sbloccata ogni 24 ore; la tappa 30 si apre il 22 gennaio 2027 alle 00:00.

## Struttura

- `index.html` — struttura e schermate
- `styles.css` — interfaccia Liquid Glass responsive, mobile-first
- `app.js` — countdown, percorso, accesso demo e pannello contenuti
- `assets/` — modello 3D

## Da completare prima della pubblicazione definitiva

- [ ] Sostituire il codice demo con verifica server-side.
- [ ] Collegare autenticazione amministratore e storage cloud.
- [ ] Inserire il modello GLB definitivo.
- [ ] Caricare i contenuti audio/video.
- [ ] Testare su OPPO reale (Chrome Android), soprattutto video, audio e rotazione 3D.
- [ ] Verificare che il sito non esponga i file originali che si desidera mantenere privati.
