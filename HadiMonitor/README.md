# HadiMonitor

Ein mehrsprachiges, responsives Infrastruktur-Dashboard von Hadi Al Hajali. Deutsch (Standard), Englisch und Arabisch, Light/Dark Mode, Serververwaltung, simulierte CPU/RAM-Messwerte und automatisch abgeleitete Meldungen.

## Lokal starten
```sh
npm ci
npm run dev
```
Open http://localhost:3000. Check the production build with `npm run build`.

## Deployment
Create an independent GitHub repository (suggested: `hadimonitor`), push all source files including the lockfile, then import it as a Next.js project in Vercel. No environment secrets are required. Add `monitor.hadihajali.de` as a custom domain and use the exact DNS record provided by Vercel in Porkbun; do not modify existing records for other projects.

## Limitations
This is a clearly marked demo, not a real monitoring service. No requests to the sample server addresses are made. Server setup and preferences persist in the current browser using localStorage; data is not synchronized between users. To monitor real servers, implement a separately secured metrics agent/API, storage, authentication and authorization, and deploy it where network access to the targets is explicitly permitted.
