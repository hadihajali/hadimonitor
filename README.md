# HadiMonitor

Mehrsprachiges Infrastruktur-Dashboard von Hadi Al Hajali. Deutsch, Englisch und Arabisch, Light/Dark Mode, Serververwaltung, simulierte Messwerte und Meldungen mit Schweregrad und Erkennungszeit.

Live: https://monitor.hadihajali.de

## Lokal starten
```sh
cd HadiMonitor
npm ci
npm run dev
# Separat: npm run build
```

## Linux-Agent (optional)
Die Beispieldaten bleiben eine Simulation. Der getrennte Live-Bereich zeigt ausschließlich echte, anonymisierte CPU- und RAM-Prozentwerte und den Zeitpunkt des letzten akzeptierten Messwerts. Ohne Konfiguration bleibt der Live-Bereich deaktiviert. Keine Hostnamen, IP-Adressen oder Prozessdaten werden veröffentlicht. Der Lese-Endpunkt ist absichtlich öffentlich, sobald das Feature aktiviert ist; nur eine ausdrücklich dafür freigegebene Maschine verwenden.

1. In Vercel eine Upstash Redis-Datenbank für dieses Projekt anbinden. Die REST-URL und der REST-Token werden ausschließlich serverseitig benötigt: `UPSTASH_REDIS_REST_URL` und `UPSTASH_REDIS_REST_TOKEN` (alternativ `KV_REST_API_URL` und `KV_REST_API_TOKEN`).
2. Einen zufälligen Agent-Token erzeugen (z.B. `openssl rand -hex 32`). In Vercel als geheime Umgebungsvariable `HADIMONITOR_AGENT_TOKEN` hinterlegen. Niemals ins Repository einchecken.
3. Erst nach Einverständnis zur Veröffentlichung der anonymen Werte `HADIMONITOR_PUBLIC_METRICS=true` für Production setzen und neu deployen. Für lokale Entwicklung die Variablen in einer ignorierten `.env.local` hinterlegen.
4. Auf Linux mit Python 3 (keine Zusatzpakete) den Agenten herunterladen, prüfen und starten:
```sh
curl -fSLo linux-agent.py https://monitor.hadihajali.de/linux-agent.py
read -rsp 'Agent token: ' HADIMONITOR_AGENT_TOKEN; echo
export HADIMONITOR_AGENT_TOKEN
python3 linux-agent.py --once
python3 linux-agent.py
unset HADIMONITOR_AGENT_TOKEN
```
Der Agent sendet standardmäßig alle 60 Sekunden (konfigurierbar über `HADIMONITOR_INTERVAL`, mindestens 30 Sekunden). Für einen dauerhaften Betrieb kann ein unprivilegierter systemd-Dienst mit einer lokalen, geschützten EnvironmentFile eingesetzt werden. Der Agent baut ausschließlich ausgehende HTTPS-Verbindungen auf; keine Ports müssen geöffnet werden.

## API
- `POST /api/metrics`: Bearer-Token erforderlich; JSON mit `cpu` und `ram` (0–100), max. 1024 Bytes. 201 bei Erfolg; 401 ohne gültiges Token.
- `GET /api/metrics`: öffentliche, anonymisierte letzte Messung (nur bei expliziter Aktivierung), Status disabled/waiting/live/stale/unavailable.
- Redis speichert exakt den neuesten Messwert; nach 150 Sekunden ohne Messung erscheint eine Warnung, nach 24 Stunden verfällt der Eintrag.
- Simulierte Server und Meldungen bleiben browserlokal; Meldungszeiten geben die erste Erkennung in der aktuellen Sitzung an, nicht den ursprünglichen Fehlerzeitpunkt.

## Grenzen
Ein einzelner Agent, kein historischer Live-Datenspeicher, keine Benutzerkonten. Die öffentliche Live-Anzeige ist für eine persönliche Demo gedacht, nicht für vertrauliche Produktionssysteme. Ohne Redis und Agent weiterhin ein funktionierendes Demo-Dashboard.
