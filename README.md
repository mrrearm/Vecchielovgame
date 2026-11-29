# La Vecchia e L'Ov Game by Ray D

Gioco arcade verticale **9:16** a livelli in cui guidi la vecchietta con la sua cesta per raccogliere le uova che cadono dai cesti sospesi, evitando le bombe accese mentre la velocità aumenta a ogni livello.

## 1. Versione HTML (già pronta)

Il file singolo autonomo è già incluso in:

- `release/la-vecchia-e-lov.html`

Puoi aprirlo direttamente in qualsiasi browser (anche offline) oppure rigenerarlo in locale con `npm run export:html`.

## 2. Versione Android APK con GitHub Actions

Il repository include la configurazione Capacitor (`capacitor.config.json`) e il workflow `.github/workflows/build-html-and-apk.yml`. Non devi configurare nulla manualmente per le build base: su GitHub le **Actions** sono già attive di default.

1. Carica il progetto su GitHub (branch `main` o `master`).
2. Apri la scheda **Actions** → **Build HTML & Android APK** (parte automaticamente al push, oppure premi **Run workflow**).
3. Al termine, scarica dagli **Artifacts**:
   - `La-Vecchia-e-LOv-APK` (`La-Vecchia-e-LOv-by-Ray-D.apk`)
   - `La-Vecchia-e-LOv-HTML` (`la-vecchia-e-lov.html`)
4. **Barra di stato Android**: `scripts/patch-android.mjs` imposta la barra di stato scura (`#1F1A16`) con icone bianche e applica i margini nativi `WindowInsetsCompat` (status bar + fotocamera/notch + barra di navigazione), così l'header del gioco resta sempre sotto orario e batteria anche su Android 15+.
5. *(Opzionale)* Per pubblicare automaticamente una **GitHub Release** su tag `v1.0.0`, verifica in **Settings → Actions → General → Workflow permissions** che sia selezionato **Read and write permissions**.

## 3. GitHub Pages (opzionale, solo se vuoi un link online)

Non è necessario attivare **Pages** per avere HTML e APK. Se però vuoi anche un indirizzo web giocabile online:

1. Vai in **Settings → Pages** del repository.
2. In **Build and deployment → Source** seleziona **GitHub Actions**.
3. Apri la scheda **Actions → Deploy GitHub Pages** e clicca **Run workflow**.
