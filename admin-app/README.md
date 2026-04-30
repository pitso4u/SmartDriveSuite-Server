# SmartDriveSuite Admin App

React/Vite admin dashboard for managing SmartDriveSuite learners, instructors,
schedules, questions, progress, packages, vehicles, finance, lesson tracking,
active sessions, QR testing, and system settings.

The app is designed for local/private-network use with the SmartDriveSuite API
server in the parent `Server` folder.

## Requirements

- Node.js and npm.
- SmartDriveSuite Server running on port `3003`.
- Browser access to the admin app on port `3001`.
- Devices on the same LAN/Wi-Fi when using automatic server discovery.

## Install

```powershell
cd C:\Users\Soets\OneDrive\Desktop\SmartDriveSuite\Server\admin-app
npm install
```

## Run

Start only the admin app:

```powershell
npm run dev
```

Open:

```text
http://localhost:3001
```

You can also use the launcher:

```powershell
.\launch-admin.bat
```

To start both the API server and admin app from the parent folder:

```powershell
cd C:\Users\Soets\OneDrive\Desktop\SmartDriveSuite\Server
.\start-all.bat
```

## Scripts

- `npm run dev` - start the Vite dev server on port `3001`.
- `npm run build` - build production files into `dist/`.
- `npm run preview` - preview the production build locally.
- `npm run lint` - run ESLint for JS/JSX files.

## Server Connection

The admin app talks to the API server on port `3003`.

Runtime connection behavior is handled by `src/utils/serverDiscovery.js`:

- Stores the selected server IP in `localStorage` under `serverIPAddress`.
- Uses `http://<server-ip>:3003/api` when a server IP is stored.
- Falls back to relative `/api` requests when no server IP is stored.
- Tests server availability through `/api/auth/login`.
- Scans common LAN subnets and IPs during discovery.

For development, you can set `VITE_SERVER_IP` so Vite proxies API calls:

```powershell
$env:VITE_SERVER_IP="192.168.0.153"
npm run dev
```

The Vite proxy forwards:

- `/api`
- `/upload_image`
- `/api/uploads`

See `NETWORK_CONFIGURATION.md`, `QUICK_START_NETWORK.md`, and
`SUBNET_DISCOVERY_UPDATE.md` for deeper network notes.

## Authentication

Protected dashboard routes require:

```text
localStorage.adminAuthenticated = "true"
```

The login page stores the admin session data in browser localStorage. Logout
also attempts to mark the active session offline through the server sessions
API before clearing local auth state.

## Current App Sections

The active sidebar routes are:

- `/` - Dashboard
- `/kpi-dashboard` - KPI Dashboard
- `/learners` - Learners
- `/instructors` - Instructors
- `/schedules` - Schedules
- `/questions` - Questions
- `/progress` - Progress Tracking
- `/packages` - Packages
- `/vehicles` - Vehicle Management
- `/financial` - Financial Management
- `/lesson-tracking` - Lesson Tracking
- `/active-users` - Active Users
- `/qr-test` - QR Code test page
- `/settings` - Settings

Additional page components exist under `src/pages/` for future or alternate
flows, including expenses, finance, license tracking, notifications, pricing,
test management, and transactions.

## Tech Stack

- React 18
- Vite 4
- React Router
- Tailwind CSS
- Axios
- Lucide React
- Recharts
- React Hook Form
- React Hot Toast
- QRCode
- date-fns

## Project Map

```text
admin-app/
  src/
    App.jsx                  Route definitions and auth guard
    main.jsx                 React entry point
    index.css                Global Tailwind styles
    components/              Shared UI and layout components
    contexts/                Theme context
    lib/api.js               Axios client and endpoint wrappers
    pages/                   Dashboard and admin feature pages
    styles/theme.css         Theme variables and theme styling
    utils/                   Server discovery, device ID, dates, QR helpers
  index.html                 Vite HTML entry
  package.json               Scripts and dependencies
  tailwind.config.js         Tailwind configuration
  vite.config.js             Vite dev server and optional proxy
  launch-admin.bat           Windows launcher for the admin dev server
```

## API Areas Used

`src/lib/api.js` wraps calls for:

- Auth and active sessions
- Learners and instructors
- Schedules and scheduling policy
- Questions, packages, and learner packages
- Dashboard metrics and KPI views
- Settings, system health, logs, maintenance, and archive actions
- Vehicles, daily vehicle logs, and maintenance
- Enrollments, payments, and daily cash-up
- Lesson details and learner licence tracking
- Test bookings, notifications, and pricing

## Build

```powershell
npm run build
```

Production files are written to:

```text
dist/
```

`dist/` is intentionally ignored by git because it is generated output.

## Troubleshooting

- If the login cannot reach the server, confirm the backend is running at
  `http://<server-ip>:3003`.
- If automatic discovery fails, enter the server IP manually from the login or
  settings flow.
- If LAN devices cannot connect, check Windows Firewall rules for TCP `3003`
  and confirm the router is not using AP/client isolation.
- If relative `/api` calls fail in development, set `VITE_SERVER_IP` and restart
  `npm run dev`.
- If browser state gets stuck, clear `serverIPAddress`, `adminAuthenticated`,
  and `adminUser` from localStorage, then log in again.

## Related Docs

- `../README.md` - main server setup and LAN configuration.
- `NETWORK_CONFIGURATION.md` - network setup details.
- `QUICK_START_NETWORK.md` - quick network start guide.
- `HOW_TO_START.md` - admin startup notes.
- `ADMIN_APP_SESSION_TRACKING.md` - session tracking behavior.
