# ALISF98 Live Stats – Einrichtung

Die Website ruft den Worker unter `/api/stats` ab. Der Worker hält API-Zugangsdaten serverseitig und gibt nur öffentliche Zählerstände zurück.

## 1. Cloudflare Worker anlegen

1. Cloudflare Dashboard öffnen: https://dash.cloudflare.com/
2. **Workers & Pages → Create → Worker** wählen.
3. Den Inhalt von `worker.js` als Worker-Code einfügen und deployen.
4. Eine Route oder Custom Domain für den Worker einrichten, z. B. `stats.alisafai.com`.
5. Falls die Worker-Adresse nicht `https://stats.alisafai.com` ist, später die URL in `index.html` als `window.ALISF98_STATS_ENDPOINT` eintragen.

## 2. Secrets im Worker hinterlegen

Unter **Worker → Settings → Variables and Secrets** diese Werte als **Secret** hinzufügen (nicht als normale Variable):

- `YOUTUBE_API_KEY` – API-Key aus einem Google-Cloud-Projekt mit aktivierter YouTube Data API v3.
- `TWITCH_CLIENT_ID` – Twitch Developer Application Client ID.
- `TWITCH_USER_ACCESS_TOKEN` – Twitch User Access Token des Kontos `alisf98`. Es muss für die Abfrage der eigenen Followerzahl gültig sein.
- `INSTAGRAM_USER_ID` – numerische Instagram Business/Creator User ID.
- `INSTAGRAM_ACCESS_TOKEN` – Instagram Login Access Token mit den nötigen Berechtigungen.
- `TIKTOK_ACCESS_TOKEN` – TikTok User Access Token mit dem Scope `user.info.stats`.

Instagram-Version ist in `wrangler.toml` als normale Variable konfiguriert und kann angepasst werden.

## 3. API-Berechtigungen

- YouTube: `channels.list` mit `part=statistics` und `forHandle` für beide öffentlichen Handles.
- Twitch: Twitch Helix User/Follower Endpunkte. Für die eigene Followerzahl ist ein passender User Access Token nötig.
- Instagram: Instagram API mit Instagram Login; das Konto muss ein professionelles Creator-/Business-Konto sein und die nötigen App-Berechtigungen besitzen.
- TikTok: TikTok Login/API Freigabe und `user.info.stats`. Die normale Display API mit `user.info.basic` liefert nicht automatisch Followerzahlen.

## 4. Frontend verbinden

Die Website erwartet JSON mit den Feldern `youtube_music`, `youtube_gaming`, `twitch`, `instagram` und `tiktok`. Nicht verbundene Plattformen liefern `null`; sie werden nicht als Live-Daten ausgegeben.

## Sicherheit

Niemals API-Keys, Client-Secrets oder Access Tokens in `index.html`, GitHub oder öffentlichen Nachrichten hinterlegen. Secrets ausschließlich im Cloudflare Worker speichern. Access Tokens können ablaufen und müssen dann erneuert werden.
