# SmartDriveSuite Server

Backend and local service launcher for SmartDriveSuite. This folder contains the
Node.js/Express API, PostgreSQL connection setup, uploaded assets, migrations,
admin app launcher scripts, and Windows packaging helpers.

## What Runs Here

- Express API server on `http://localhost:3003` by default.
- PostgreSQL-backed data access through `db.js`.
- UDP server-status broadcast on port `45000` so mobile/tablet clients can
  discover the server on the local network.
- Static uploaded files served from `/api/uploads`.
- Admin app tooling in `admin-app`.
- Windows launchers for starting the server and admin app together.

## Requirements

- Node.js and npm.
- PostgreSQL.
- Windows PowerShell for the setup and launcher scripts.
- Same Wi-Fi/LAN access for tablets, mobile apps, and admin devices that need
  to reach this machine.

## Environment

Create or update `.env` in this folder.

```env
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=your_password_here
DB_DATABASE=smartdrive

PORT=3003
BROADCAST_PORT=45000
BROADCAST_INTERVAL=5000
MEMORY_MONITOR_INTERVAL=30000
MAX_UPLOAD_SIZE=10mb
NODE_ENV=development
```

Important: `db.js` reads `DB_DATABASE`, while some older examples may mention
`DB_NAME`. Use `DB_DATABASE`.

## Install

```powershell
cd C:\Users\Soets\OneDrive\Desktop\SmartDriveSuite\Server
npm install
```

If you also need the admin app:

```powershell
cd C:\Users\Soets\OneDrive\Desktop\SmartDriveSuite\Server\admin-app
npm install
```

## Run

Start only the API server:

```powershell
cd C:\Users\Soets\OneDrive\Desktop\SmartDriveSuite\Server
npm start
```

`npm start` runs `nodemon server.js`, so it will restart automatically while
you edit server files.

Start the server and admin app together:

```powershell
cd C:\Users\Soets\OneDrive\Desktop\SmartDriveSuite\Server
.\start-all.bat
```

Other useful launchers:

- `launch-server.bat` starts the API server in a command window.
- `start-server.bat` starts the API server directly.
- `start-admin-app.bat` starts the admin app.
- `start-server-debug.bat` is useful when diagnosing startup problems.

## API Overview

The main route groups mounted by `server.js` include:

- `/api/auth`
- `/api/learners`
- `/api/instructors`
- `/api/questions`
- `/api/packages`
- `/api/learner_packages`
- `/api/progress-tracking`
- `/api/schedules`
- `/api/dashboard`
- `/api/settings`
- `/api/controls`
- `/api/signs`
- `/api/rules`
- `/api/vehicles`
- `/api/enrollments`
- `/api/payments`
- `/api/daily-cashup`
- `/api/test-bookings`
- `/api/lesson-details`
- `/api/learners-license-info`
- `/api/notifications`
- `/api/course-pricing`
- `/api/lesson-pricing`
- `/api/special-courses`
- `/api/daily-vehicle-logs`
- `/api/vehicle-maintenance`
- `/api/sessions`
- `/api/uploads`

Useful checks:

```text
http://localhost:3003/api/status
http://localhost:3003/api/test
```

Use the machine's LAN IP instead of `localhost` when testing from another
device:

```text
http://<server-ip>:3003/api/test
```

## File Uploads

Image uploads go through:

```text
POST /upload_image
```

Uploaded files are stored in `uploads/` and served from:

```text
/api/uploads/<filename>
```

Only image MIME types are accepted by the upload handler.

## LAN / Tablet Connectivity

Mobile apps and tablets will time out unless Windows and the router allow local
traffic to this machine.

1. Set the Wi-Fi network profile to Private:
   `Settings > Network & Internet > Wi-Fi > your network > Network profile type`.
2. Allow inbound TCP `3003` through Windows Defender Firewall.
3. Allow UDP `45000` if clients rely on automatic server discovery.
4. Enable ICMP echo requests if you want to test with `ping`.
5. Disable router AP/client isolation and guest isolation for the Wi-Fi network.

Firewall rule for the API port:

```powershell
New-NetFirewallRule `
  -DisplayName "SmartDriveSuite Node Server 3003" `
  -Direction Inbound `
  -Protocol TCP `
  -LocalPort 3003 `
  -Action Allow `
  -Profile Private
```

Optional firewall rule for UDP discovery:

```powershell
New-NetFirewallRule `
  -DisplayName "SmartDriveSuite Discovery UDP 45000" `
  -Direction Inbound `
  -Protocol UDP `
  -LocalPort 45000 `
  -Action Allow `
  -Profile Private
```

## Database

The server checks PostgreSQL on startup with `SELECT NOW()`. If the database is
not reachable, the API may start but `/api/status` will report that the server
is not ready.

Common database helpers in this folder include:

- `setup-db.js`
- `migrations/`
- `run_migration.bat`
- `run_registration_date_migration.bat`
- `run_remove_active_package_id_migration.bat`
- `run_instructor_status_migration.bat`

Before running migration scripts, confirm the `.env` values point at the
database you intend to change.

## Build and Test

Run tests:

```powershell
npm test
```

Build transpiled output:

```powershell
npm run build
```

Build the Windows executable:

```powershell
npm run build-executable
```

Build the admin app:

```powershell
npm run build-admin
```

## Troubleshooting

- If another device cannot connect, test from that device's browser with
  `http://<server-ip>:3003/api/test`.
- If `npm start` fails, confirm `node_modules` exists or run `npm install`.
- If the server reports database errors, check `DB_HOST`, `DB_PORT`, `DB_USER`,
  `DB_PASSWORD`, and `DB_DATABASE`.
- If discovery does not work, check UDP port `45000`, router isolation settings,
  and that the device is on the same network.
- If images do not load, confirm the file exists under `uploads/` and test the
  `/api/uploads/<filename>` URL directly.
- Logs are written through `logger.js`; check `combined.log`, `error.log`, and
  the `logs/` folder when debugging.

## Project Map

- `server.js` - Express app, route mounting, upload endpoint, status broadcast,
  memory monitoring, and session cleanup.
- `db.js` - PostgreSQL pool and query helper.
- `routes/` - API route modules.
- `models/`, `repositories/`, `middlewares/`, `utils/` - supporting backend
  code.
- `migrations/` and root migration scripts - database updates.
- `admin-app/` - admin frontend app.
- `instructorMobiApp/` - instructor mobile app.
- `uploads/` - uploaded images and assets.
- `portable-bundle/` and `SmartDriveSuite-Server.exe` - packaged server output.
