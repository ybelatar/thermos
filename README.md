# Thermos · Brévane

Thermos helps the Paris and Lyon teams check an invoice, prepare a follow-up or resolve a scheduling conflict using the synthetic Brévane export of 1 December 2026.

The French interface follows [Calme](design/README.md). Each of the five departments opens on **À décider**. **À valider** holds editable drafts. **Confié aux agents** controls which rule-based checks appear first. No email, payment or operational change leaves the browser. Notes, approvals and review flags are local to the current browser and origin.

**Live app:** [brevane-os-three.vercel.app](https://brevane-os-three.vercel.app)

## Run locally

Use Node 24, npm and Python 3. From the repository root run

```sh
npm ci --prefix app
npm run build --prefix app
npm run preview --prefix app
```

Open the URL Vite prints or open `app/dist/Thermos.html` offline. Use `npm run dev --prefix app` for development. The first build regenerates the [audit](audit/README.md) and snapshot from the original exports. Run `npm test --prefix app` and `npm run test:api --prefix app` with Chrome installed. Set CHROME to a Chromium executable if needed.

## Check a record

1. Open Finance and search for `FA2026-015281` with Ctrl+K or Cmd+K. Inspect the invoice, prepare a reminder and save the draft.
2. Select Lyon and open Anomalies. Compare the technician's note with the original invoice and customer record before marking it reviewed.
3. In Interventions, open Créneaux partagés and follow a job to its assigned technician. The active schedule runs from 1 to 5 December.

## Connect PostgreSQL

The [server](backend/server.js) serves the connected build and a read-only JSON API from one origin. See [production setup](deploy/README.md) and [database schema](app/database/README.md). After the local build above, export a server-only DATABASE_URL and run

```sh
npm ci --prefix backend
node backend/derive.js
npm test --prefix backend
VITE_API_BASE_URL=/api/v1 npm run build --prefix app
npm start --prefix backend
```

The connected build replaces the offline output. It excludes the snapshot and returns a retry screen if the database request fails. The application is intended only for the public synthetic case. It has no authentication or access control for real company data.

## Reconcile the figures

The [finance mockup](analysis/figures/finance.json) uses the export as delivered. All 41,324 invoices are included, with 13 future issue dates flagged. The 3,772 rows without payment total €3,440,530.47. Of those, €1,935,921.89 was due before 1 December. The app rounds the final total to €1,935,922. The [historical audit](audit/README.md) instead reconstructs 30 November, excluding later issues and reversing later payments. The receipts chart ends in November. The customer count is by source identifier, with no silent SIRET merge.

The [original findings](analysis/ISSUES.md) and [audit calculations](audit/analyze.py) have different time windows and assumptions. Potential billing discrepancies and warranty opportunities need human review. They are never added to cash collected.

## How we used AI

```mermaid
flowchart LR
  A[Brévane exports and interviews] --> B[Audit scripts and data reconciliation]
  C[Claude Design Calme screens] --> D[Codex React implementation]
  B --> D
  B --> E[PostgreSQL projections]
  D --> F[Playwright desktop and mobile checks]
  E --> G[API and database integration tests]
  F --> H[GitHub Actions]
  G --> H
  H --> I[Docker and Caddy on VPS]
```

Planned production URL [brevane.ybelatar.com](https://brevane.ybelatar.com). See the [submission template](templates/SUBMISSION.md) for the separate hackathon entry. The UI uses Geist, Geist Mono and Lucide.
