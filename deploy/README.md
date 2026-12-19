# Thermos deployment

The [workflow](../.github/workflows/deploy.yml) tests pull requests, then builds and deploys a single frontend and API image on pushes to main. Manual dispatch on main retries a deployment. The VPS receives the tested image through SSH. It needs no GitHub checkout or npm credentials.

## One-time setup

Use the existing VPS account with Docker Compose v2, the external network `n8n_default` and Caddy container `n8n-caddy-1`. The Thermos service has no published host port. Only Caddy routes [brevane.ybelatar.com](https://brevane.ybelatar.com) to `thermos:3000`. The first release backs up the shared Caddyfile, adds the site if absent, validates the configuration and reloads Caddy.

Configure GitHub production secrets VPS_HOST, VPS_USER, VPS_KNOWN_HOSTS (the verified host entry) and VPS_SSH_KEY (a dedicated deployment key). Use a protected main branch. Store DATABASE_URL only on the VPS in `~/.config/thermos/database.env` with mode 600. Use a PostgreSQL connection URI with certificate verification and a dedicated read-only role. The role needs schema usage and SELECT with matching row policies on customers, invoices, dispatch, inventory, warehouse_stock, equipment, contracts, employees, quotes and emails in the private thermos schema. The inventory view uses invoker permissions. Do not grant browser roles access. Verify the role can read actual rows before deploying.

## API

- GET /healthz checks database connectivity.
- GET /api/v1/workspace returns JSON with asOf, data, localState set to true and an empty state object. The server coalesces requests and caches the result for 60 seconds. Failures return 503 and clear the cache.
- [workspace.sql](../backend/workspace.sql) projects eight collections. The latest 500 emails include attachment names only. [derive.js](../backend/derive.js) supplies the two calculated review lists and invoice holds from the matching December export at build time. Refresh the audit and database together if changing snapshots.
- The [client](../app/api.js) validates fields and unique IDs. Dates are ISO calendar dates and amounts are numbers in euros. Drafts and reviews remain local. A future backend can opt into writes by returning localState false and accepting PUT /state/{encodedKey} under the API prefix with a JSON value field. The starter server has no write route.

## Release checks

CI imports the data into a disposable PostgreSQL 17 service, runs the connected browser check and rolls the transaction back. Never run the integration fixture against the production database. After deployment, Compose checks health and the release script checks the workspace. A failed container check switches back to the previous image if available. The final public smoke test verifies the page title and a nonempty invoice list. To redeploy a retained image on the VPS, run `cd ~/thermos && bash deploy/release.sh COMMIT_SHA` using its full 40-character hash.
