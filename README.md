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

AI helped us build Thermos. The product itself makes no model calls: its five agents are deterministic checks that prepare drafts for a person to approve.

![AI built it, rules run it, people approve it. Top: how we build with AI. The coding agents share one brief (AGENTS.md and four Kaoly skills). Claude Design, Codex and Claude Code each produce one output that must pass a check: the team's choice of design, browser and API tests with a pull request review, and a review of doubtful figures. GitHub Actions deploys only after the tests pass. Underneath, 48 raw files and the audit scripts are the source of truth. Bottom: how the product runs, from the 1 December export through an integrity gate and a read-only API to five rule-based agents and a person who reviews every draft.](docs/ai-workflow.png)

<details>
<summary>Text version of the diagram (Mermaid). The image source is <a href="docs/ai-workflow.html">docs/ai-workflow.html</a>.</summary>

```mermaid
flowchart LR
  subgraph Build["1 · How we build with AI"]
    direction TB
    K["Shared brief<br/>AGENTS.md · four Kaoly skills"]
    T["Source of truth<br/>48 raw files · audit/analyze.py · SQL checks"]
    D1["Claude Design<br/>four screen directions"] --> D2["Calme mockups"] --> D3{"Team keeps direction D"}
    K --> C1["Codex<br/>workspace · API · release workflow"] --> C2["App, API and CI"] --> C3{"Browser and API tests<br/>pull request review"}
    K --> P1["Claude Code<br/>deck and figure checks"] --> P2["12-slide pitch"] --> P3{"Doubtful figures<br/>go to the team"}
    S1["GitHub Actions<br/>one image, every test"] --> S2["Docker and Caddy on a VPS"] --> S3{"Live check<br/>site and API"}
    T --> D1
    T --> C3
    T --> P3
    C3 --> S1
  end

  subgraph Runtime["2 · How the product runs"]
    direction TB
    R1["Brévane export of 1 December 2026<br/>Paris and Lyon files"] --> R2["Integrity gate<br/>source file digests · every row mapped"]
    R2 --> R3["PostgreSQL projections<br/>and audit results"]
    R3 --> R4["Read-only JSON API<br/>/api/v1"]
    R1 -.-> S1["Offline snapshot<br/>static build"]
    R4 --> R5["Five rule-based agents<br/>Octave · Lise · Gaspard · Maud · Elie<br/>deterministic checks and template drafts<br/>no model call at runtime"]
    S1 -.-> R5
    R5 --> R6["Calme French workspace<br/>À décider · À valider · Confié aux agents"]
    R6 --> R7{"Human review"}
    R7 -->|"approve"| R8["Approved draft stays in the browser<br/>nothing is sent"]
    R7 -->|"edit or flag"| R6
  end

  Build -. "ships" .-> Runtime
```

</details>

- **No model at runtime, by choice.** Brévane is preparing a court safeguard plan. Every amount in a reminder, alert or draft comes from a source row, so nothing can be invented in front of a customer. Invoices in potential dispute are excluded from reminders.
- **Checking the data before writing code.** SQL checks confirm each source file's digest and map every exported row to a table. Our figures are compared with the CFO's (€3.47M of receivables), and every gap is written up in the [audit](audit/README.md).
- **We deploy exactly what we tested.** GitHub Actions runs the Playwright desktop and mobile checks and the API and database tests. It then deploys that same image over SSH and checks the public frontend and API.

Planned production URL [brevane.ybelatar.com](https://brevane.ybelatar.com). See the [submission template](templates/SUBMISSION.md) for the separate hackathon entry. The UI uses Geist, Geist Mono and Lucide.
