# Sopralluogo: installazione

App per i verbali di sopralluogo sullo stato di conservazione. Funziona offline e tiene tutti i dati sul telefono, senza un server che li riceva. Esporta il verbale in PDF, ODT, DOCX e Markdown con le foto.

Va pubblicata **una sola volta** su un indirizzo HTTPS; poi la installi dal telefono. Scegli una delle due strade.

## A. GitHub Pages (la più semplice)

1. Su github.com crea un repository pubblico, per esempio `sopralluogo`.
2. Carica **tutto il contenuto** di questa cartella (index.html, app.js, sw.js, manifest.webmanifest, le cartelle `lib` e `icons`) con *Add file → Upload files*.
3. *Settings → Pages → Branch: main / (root) → Save*. Dopo un minuto l'app è su `https://<tuo-utente>.github.io/sopralluogo/`.

Il codice è pubblico (compreso il piè di pagina con i contatti del laboratorio), i sopralluoghi no: restano sul telefono.

## B. Sul NAS (Docker + Tailscale)

```bash
# copia la cartella sul NAS, poi:
docker run -d --name sopralluogo --restart unless-stopped \
  -p 8088:80 -v /percorso/sopralluogo-app:/usr/share/nginx/html:ro nginx:alpine
sudo tailscale serve --bg 8088
```

L'app sarà su `https://<nome-nas>.<tailnet>.ts.net/`. Servono i certificati HTTPS attivi nella console Tailscale (*DNS → HTTPS Certificates*). Tailscale deve essere acceso sul telefono solo per installare e aggiornare l'app; dopo funziona anche senza rete.

## Installare sul telefono

Apri l'indirizzo con **Chrome** su Android → menu ⋮ → **Installa app** (o *Aggiungi a schermata Home*). L'icona si comporta come un'app normale, a schermo intero.

## Uso

- **Esporta verbale**: scegli il formato, poi **Salva** (finisce in Download) o **Condividi…** (Drive, email, WhatsApp… dove Android lo permette).
- **Backup completo** (nell'elenco): un .zip con tutti i sopralluoghi e le foto. **Ripristina** lo ricarica, anche su un altro telefono. Fanne uno ogni tanto: disinstallare l'app o cancellare i dati di Chrome cancella anche i sopralluoghi.

## Aggiornare l'app

Sostituisci i file e cambia `VERSIONE` in `sw.js` (es. `sopralluogo-1.1`). Al riavvio successivo il telefono prende la nuova versione; i dati restano.

## Personalizzare

In cima ad `app.js`: `ALT` (termini rapidi del degrado), `SUPP` (supporti), `LEG` (legature), `STATI`, `PRIO`, `DEF_RED` e `DEF_FOOT` (intestazione e piè di pagina predefiniti).
