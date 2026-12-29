# HadiMonitor

Mehrsprachiges Web-Dashboard zur Überwachung einer simulierten IT-Infrastruktur. Entwickelt mit Next.js und TypeScript.

**Live-Demo:** https://hadimonitor.vercel.app

## Funktionen

- Dashboard für CPU-, RAM- und Speicherauslastung
- Server anlegen, verwalten und entfernen
- Status, Ressourcenverlauf und automatisch erzeugte Meldungen
- Simulierte Messwerte mit Start- und Pause-Funktion
- Einstellungen und Serverliste lokal im Browser speichern
- Deutsch, Englisch und Arabisch, Dark Mode und responsives Layout

## Technik

- Next.js, React, TypeScript
- Tailwind CSS, Lucide Icons
- JSON-Beispieldaten und localStorage
- Deployment auf Vercel

## Lokal starten

```bash
cd HadiMonitor
npm ci
npm run dev
```

Dann http://localhost:3000 öffnen.

## Demo-Hinweis

Alle Messwerte sind simuliert. Für die Überwachung echter Server wären zusätzlich ein abgesicherter Monitoring-Agent, eine API, Authentifizierung und persistente Datenspeicherung erforderlich.

**Portfolio:** https://hadihajali.de
