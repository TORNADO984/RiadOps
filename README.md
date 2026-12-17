# RiadOps

**A premium 3D operations workspace for Moroccan riads.** Explore a richly detailed riad from the courtyard to the rooftop, enter twelve distinct rooms through an eye-level 360° tour, and manage the daily work behind every guest stay.

Built with Next.js, TypeScript, Three.js, PostgreSQL, Prisma and Better Auth. The included Riad Nour demo combines a navigable architectural model with room status, housekeeping, inspections, maintenance, galleries and reports. Room readiness follows the latest approved cleaning and closure of every blocking repair.

## Visiting Riad Nour

Open [the public homepage](http://localhost:3000/) for the property film, aerial level selector and gallery. Choose **Explorer le riad**, select a floor, open a room and choose **Entrer à 360°**. The public page uses the fictional room catalogue and does not query guest or staff records. Reduced motion disables automatic video playback.

Use [Espace équipe](http://localhost:3000/?staff=1) for sign-in and the local demo. The screenshots below show the operational workspace.

## Screenshots

| Riad and courtyard | Eye-level 360° tour |
| --- | --- |
| ![Aerial view of Riad Nour](docs/screenshots/aerial.png) | ![360-degree view from the riad courtyard](docs/screenshots/courtyard-360.png) |

| Distinct rooms | Rooftop penthouse |
| --- | --- |
| ![Blue suite](docs/screenshots/blue-suite.png) | ![Penthouse bedroom](docs/screenshots/penthouse.png) |

| Room atlas | Housekeeping on mobile |
| --- | --- |
| ![Room atlas and status](docs/screenshots/room-atlas.png) | ![Mobile housekeeping workflow](docs/screenshots/housekeeping-mobile.png) |

The architectural models and room images illustrate a fictional property. They are not scans or photographs of an actual riad.

## Explore the demo

Riad Nour opens with a photographic aerial view. Choose **Explorer en 3D** to open the building model. Choose **Piscine** to enter the courtyard or use **Vue immersive** to hide the workspace navigation. **Opérations** jumps to the daily tasks. Other management pages have a compact **Riad en 3D** control to expand the model. Tap a pavilion to enter a penthouse or choose a floor from the navigation. Each floor has numbered rooms and shared areas. The room photographs below the model also take you directly inside.

The twelve example rooms have individual floor plans. Try the private garden in 103, the blue hammam in 105 and the raised bedroom in 108. **Toit-terrasse** includes Penthouse Menthe (111) with its own pool and Penthouse Cannelle (112) with a circular spa and outdoor dining area. The areas include private outdoor space.

Inside a room, choose a task beneath the photograph, or select **Plan 3D** and touch an object for related cleaning steps, instructions, equipment notes or maintenance tickets. Use the tour buttons to view the bed, bathroom, mirror, salon and the window or outdoor area. **Vue entière** returns to the full model. The pin icon shows or hides touch targets. Drag to rotate or use the arrow keys, plus, minus and Home. **Ouvrir la chambre** opens the operational record and the demo gallery. Every room remains accessible regardless of status.

Layouts, sizes and gallery images are illustrations. Occupancy, inspection, housekeeping and maintenance come from live records. Hotspots use the wording of existing checklist items and tickets to suggest related room parts. When WebGL is unavailable the courtyard has a still view, and both floor plans and rooms use a software renderer. The reflective mirrors require WebGL and floating-point render targets.

### Eye-level 360° tour

Choose **Visite 360°** in the staff workspace or **Entrer à 360°** on the public site. Each Riad Nour room opens in a generated panorama. Drag to turn, scroll to zoom, press Home to recenter and Escape to close. The arrows work when the viewer has focus.

Each of the twelve rooms has five linked panoramas. Use the bottom controls to move between the overall view, bedroom, bath, salon and window or outdoor space. The courtyard has one panorama and four zoomable detail photographs. Choose **Matin** or **Nuit** to change the lighting across the tour, floor selector and 3D models. This preference is saved in the browser.

Walking is active as soon as you enter a Riad Nour room. Drag to look around. Hold WASD, ZQSD or the on-screen arrows to walk in the photo. Tap the floor to take a step or a marker to approach a destination. To return to the room overview, back up, follow the door marker or choose **360°**. The staff workspace still has a separate **Plan 3D** for inspecting equipment.

WebGL projects each image onto a surface built from estimated depth, allowing short movements around the capture point. Moving between areas transitions to a linked panorama. These generated views may differ in their furnishings or geometry. Browsers without WebGL use a cylindrical canvas with directional pan and zoom. Reduced motion skips automatic camera movement and fades.

With Chrome installed and the seeded demo running, `node --env-file=.env scripts/check-walk.mjs --all` tests a complete turn, 65 viewpoints and mobile entry. It saves screenshots in `artifacts/3d/walk/`.

## Run locally

Install Node.js 22.12 or later, npm, and Docker with Compose. From this project directory in PowerShell:

```powershell
if (!(Test-Path .env)) { Copy-Item .env.example .env }
notepad .env
docker compose up -d --wait
npm ci
npm run db:migrate
npm run dev
```

Set a unique `BETTER_AUTH_SECRET` in `.env` before starting. Generate one with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. Open [RiadOps](http://localhost:3000). Keep `BETTER_AUTH_URL` consistent with the URL used in the browser.

### Restart an installed copy from Windows Command Prompt

If RiadOps is on your OneDrive Desktop, open Docker Desktop, then run these commands in Command Prompt. Keep the window open while you use [RiadOps](http://localhost:3000).

```bat
cd /d "%USERPROFILE%\OneDrive\Desktop\RiadOps"
docker compose up -d --wait
npm run dev
```

To run the optimized server, use `npm run build` followed by `npm start` in place of `npm run dev`. Run one server at a time on port 3000.

Run the daily summaries in another terminal with `npm run worker`. Use `npm run worker -- --once` for a single pass. [Mailpit](http://localhost:8025) receives development email. PostgreSQL, SMTP and the inbox use loopback ports 5435, 1025 and 8025 respectively.

### Fictional Riad Nour workspace

In `.env`, set `RIADOPS_DEMO=true` and choose a local `RIADOPS_DEMO_PASSWORD` (10–128 characters). Run `npm run db:seed` before starting the web server with those values. If the server was running while you changed them, restart it. Click **Explorer la démo Riad Nour** or sign in as one of these fictional users with the shared demo password.

- Owner — `direction@riadnour.test`
- Manager — `gestion@riadnour.test`
- Housekeepers — `fatima@riadnour.test`, `khadija@riadnour.test`, `amina@riadnour.test`
- Technician — `maintenance@riadnour.test`

The seed creates one explicitly marked demonstration property with 12 rooms. Rerunning it leaves the existing demo data and credentials intact. Demo sign-in is available only when explicitly enabled with a loopback authentication URL.

For existing demo installations, run `npm run db:migrate` to upgrade rooms 111 and 112. The migration preserves assignments, history and any custom names.

### Start an empty workspace

Use the default `RIADOPS_DEMO=false` and skip the demo seed. Provision the first owner and property:

```powershell
$env:OWNER_NAME = "Nour Amrani"
$env:OWNER_EMAIL = "nour@example.test"
$env:OWNER_PASSWORD = "<choose a unique password of at least 10 characters>"
$env:ORGANIZATION_NAME = "Maison Amrani"
$env:PROPERTY_NAME = "Riad Amrani"
$env:PROPERTY_CITY = "Marrakech"
npm run db:owner
Remove-Item Env:OWNER_PASSWORD
```

Sign in, open **Paramètres**, and create the rooms, their zones and cleaning instructions. Owners can add properties from those settings. Provision staff in the same way:

```powershell
$env:ORGANIZATION_ID = "<ID printed by npm run db:owner>"
$env:STAFF_NAME = "Amal Benali"
$env:STAFF_EMAIL = "amal@example.test"
$env:STAFF_PASSWORD = "<choose a unique password of at least 10 characters>"
$env:STAFF_ROLE = "MANAGER"
npm run db:staff
Remove-Item Env:STAFF_PASSWORD
```

Use `MANAGER`, `HOUSEKEEPER` or `TECHNICIAN` for team accounts. The `PROPERTY_ID` environment variable is optional during provisioning. Otherwise the owner grants access under **Équipe et accès** for each property. There is no public registration.

## Verification commands

```powershell
npm run lint
npm run typecheck
npm test
npm run test:integration
npm run build
```

The integration test expects the running app, PostgreSQL and Mailpit on the documented local ports. It creates and removes isolated database fixtures and sends two messages to the development inbox. It exercises the HTTP workflow under four roles, concurrent assignment, resubmission after rework, CSV authorization, authorized attachments, and scheduled delivery with retry and recipient deduplication.

With the demo seeded, the server running and Chrome installed, run `npm run screenshots:3d` to test the atlas and produce page captures in `artifacts/3d/`, a comparison sheet in `artifacts/3d/collection.png` and twelve room captures in `artifacts/3d/rooms/`. Add `-- --interiors` for five close-ups per room in `artifacts/3d/interiors/`. The walkthrough covers direct courtyard and furniture selection, each floor, departments, room statuses, galleries, drag and reset, touch, Arabic RTL and the software renderer on desktop, tablet and phone layouts. Run `npm run screenshots` to verify the regular workspace and report print view.

## Architecture

- **Web.** Next.js App Router and TypeScript. Server components fetch scoped rows and property-local timestamps. Interactive screens use React, Tailwind CSS, Lucide, local fonts and native form controls and dialogs. Locale is stored in a browser preference cookie and property settings carry the default locale for its workspace and summaries.
- **Roles and data.** Better Auth uses PostgreSQL sessions and email/password credentials. Each request checks organization membership and property grants. Owners inherit access to their organization’s properties. Operational statements use serializable transactions, versioned room, task and ticket writes, and an append-only actor and timestamp log. A persisted request key deduplicates new issue reports. Archiving preserves operational history.
- **Uploads.** The local disk adapter stores generated WebP files outside the public tree. It caps uploads at three 5 MiB images per request and nine per task or ticket, validates raster contents, and strips metadata during re-encoding. Authenticated download routes recheck visibility against the current user’s assignment or supervisor access.
- **Reports and worker.** The daily report combines the current room snapshot with the property’s local-day activity. CSV output escapes fields and neutralizes formula prefixes. PostgreSQL keeps one email job per property, local day and recipient, and the worker uses time-limited leases and exponential retry. A deterministic Message-ID links retries. All persisted instants use timezone-aware UTC storage and property schedules default to `Africa/Casablanca`.

## Production considerations

The local photo adapter assumes one shared filesystem. Use private object storage, coordinated database and file backups, and file reconciliation for deployment. Account creation currently uses local administration commands and rate limiting uses the Better Auth single-instance configuration. Replace the development SMTP service and use a provider with delivery idempotency if you need a strong guarantee against repeat messages after an SMTP acceptance and before the database acknowledgement. The worker sends the current local day’s digest and resumes already-enqueued retries after downtime. Scheduling uses the recipient list at enqueue time. The browser review and tests target the local stack.

Stack references: [Next.js installation](https://nextjs.org/docs/app/getting-started/installation), [Prisma 7 compatibility and migration](https://www.prisma.io/docs/guides/upgrade-prisma-orm/v7), and [Better Auth’s Prisma adapter](https://better-auth.com/docs/adapters/prisma).

## License

RiadOps is available under the [MIT License](LICENSE). See [asset sources and licenses](ASSETS.md) for details about the imagery, fonts and icons.
