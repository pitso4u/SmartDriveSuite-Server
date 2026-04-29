# Instructor Tablet App - Backend API

Version: 1.0  
Author: Pitso / Team  
Date: 2025-10-08

## Overview

Backend API infrastructure for the SmartDrive Instructor Tablet App - a comprehensive lesson tracking, odometer logging, and offline-first mobile application for driving school instructors.

## Architecture

```
[Instructor Tablet (React Native + SQLite)]
            ↕️ HTTPS / JWT Auth
    [Node.js + Express + PostgreSQL]
            ↕️
    [Admin Web Dashboard (React)]
```

## Key Features

- ✅ **Session Management**: Start, pause, resume, and end driving lessons
- ✅ **Odometer Tracking**: Per-vehicle and per-session kilometer logging
- ✅ **QR Code Scanning**: Quick learner profile access via QR codes
- ✅ **Offline-First Sync**: SQLite local storage with push/pull synchronization
- ✅ **JWT Authentication**: Secure instructor login with access & refresh tokens
- ✅ **Push Notifications**: Device registration and notification scheduling
- ✅ **Audit Logging**: Complete audit trail for all critical actions
- ✅ **Role-Based Access**: Instructor, Admin, and Learner roles

## Database Schema

### New Tables

1. **vehicles** - Vehicle fleet management
2. **sessions** - Lesson session tracking
3. **vehicle_logs** - Odometer reading history
4. **notifications** - Push notification queue
5. **audit_logs** - System audit trail
6. **devices** - Push notification device registry

### Updated Tables

- **learners** - Added `qr_code`, `total_hours`, `total_km`, `is_active`
- **instructors** - Added `username`, `password_hash`, `role`, `is_active`

## API Endpoints

### Authentication (v1)

Base: `/api/v1/instructor-auth`

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/login` | Instructor login | ❌ |
| POST | `/refresh` | Refresh access token | ❌ |
| POST | `/logout` | Logout (audit only) | ❌ |
| POST | `/register` | Register new instructor | ❌ |

**Example Login Request:**
```json
POST /api/v1/instructor-auth/login
{
  "username": "john_instructor",
  "password": "securepassword"
}
```

**Example Response:**
```json
{
  "status": "success",
  "message": "Login successful",
  "accessToken": "eyJhbGciOiJIUzI1NiIs...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIs...",
  "instructor": {
    "id": 1,
    "username": "john_instructor",
    "name": "John Smith",
    "email": "john@example.com",
    "role": "instructor"
  }
}
```

### Session Management (v1)

Base: `/api/v1/sessions` (Requires: Instructor Auth)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/start` | Start new lesson |
| POST | `/end` | End lesson |
| POST | `/pause` | Pause lesson |
| POST | `/resume` | Resume paused lesson |
| GET | `/:id` | Get session details |
| GET | `/instructor/:instructorId` | Get instructor sessions |

**Example Start Session:**
```json
POST /api/v1/sessions/start
Authorization: Bearer <token>
{
  "learnerId": 123,
  "vehicleId": "uuid-vehicle-id",
  "startKm": 45678.5,
  "startTime": "2025-10-08T09:00:00Z",
  "clientId": "uuid-client-generated",
  "deviceId": "device-token-123"
}
```

**Example End Session:**
```json
POST /api/v1/sessions/end
Authorization: Bearer <token>
{
  "sessionId": "uuid-session-id",
  "endKm": 45698.5,
  "endTime": "2025-10-08T10:30:00Z",
  "notes": "Good progress on parallel parking",
  "activityLog": [
    {
      "type": "driving",
      "startTime": "2025-10-08T09:00:00Z",
      "endTime": "2025-10-08T10:30:00Z",
      "activity": "Highway driving practice"
    }
  ]
}
```

### Vehicle Management (v1)

Base: `/api/v1/vehicles` (Requires: Auth)

| Method | Endpoint | Description | Auth Level |
|--------|----------|-------------|------------|
| GET | `/` | List all vehicles | Instructor |
| GET | `/:id` | Get vehicle details | Instructor |
| POST | `/` | Create vehicle | Admin |
| PUT | `/:id` | Update vehicle | Admin |
| DELETE | `/:id` | Deactivate vehicle | Admin |
| POST | `/:id/odometer` | Log odometer reading | Instructor |
| GET | `/:id/logs` | Get odometer logs | Instructor |
| GET | `/:id/sessions` | Get vehicle sessions | Instructor |

### Offline Sync (v1)

Base: `/api/v1/sync` (Requires: Instructor Auth)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/push` | Push local changes to server |
| GET | `/pull?since=<timestamp>` | Pull server changes |
| GET | `/status` | Get sync status |

**Example Sync Push:**
```json
POST /api/v1/sync/push
Authorization: Bearer <token>
{
  "deviceId": "device-token-123",
  "deviceInfo": {
    "type": "android",
    "name": "Samsung Galaxy Tab",
    "appVersion": "1.0.0",
    "osVersion": "Android 12"
  },
  "sessions": [
    {
      "clientId": "uuid-client-1",
      "learnerId": 123,
      "vehicleId": "uuid-vehicle-1",
      "startTime": "2025-10-08T09:00:00Z",
      "endTime": "2025-10-08T10:30:00Z",
      "startKm": 45678.5,
      "endKm": 45698.5,
      "totalKm": 20.0,
      "totalTime": "1.5 hours",
      "status": "completed",
      "notes": "Great session",
      "activityLog": []
    }
  ],
  "vehicleLogs": []
}
```

**Example Sync Pull:**
```json
GET /api/v1/sync/pull?since=2025-10-08T00:00:00Z
Authorization: Bearer <token>

Response:
{
  "status": "success",
  "data": {
    "sessions": [...],
    "learners": [...],
    "vehicles": [...],
    "notifications": [...]
  },
  "syncTimestamp": "2025-10-08T12:00:00Z"
}
```

### QR Code Management (v1)

Base: `/api/v1/qr-codes`

| Method | Endpoint | Description | Auth Level |
|--------|----------|-------------|------------|
| POST | `/generate/:learnerId` | Generate QR code | Admin |
| POST | `/regenerate/:learnerId` | Regenerate QR code | Admin |
| POST | `/scan` | Scan & validate QR code | Instructor |
| POST | `/bulk-generate` | Generate for all learners | Admin |

**Example QR Scan:**
```json
POST /api/v1/qr-codes/scan
Authorization: Bearer <token>
{
  "qrCode": "eyJsaWQiOjEyMywidj..."
}

Response:
{
  "status": "success",
  "learner": {
    "id": 123,
    "name": "Jane Doe",
    "email": "jane@example.com",
    "contactNumber": "1234567890",
    "packageType": "CODE8",
    "totalHours": 15.5,
    "totalKm": 234.5,
    "status": "Active"
  }
}
```

### Notifications (v1)

Base: `/api/v1/notifications`

| Method | Endpoint | Description | Auth Level |
|--------|----------|-------------|------------|
| POST | `/devices/register` | Register device | Any |
| POST | `/devices/unregister` | Unregister device | Any |
| GET | `/` | Get user notifications | Any |
| PUT | `/:id/read` | Mark as read | Any |
| POST | `/schedule` | Schedule notification | Admin |
| POST | `/send-bulk` | Send bulk notifications | Admin |
| GET | `/unread-count` | Get unread count | Any |

## Setup Instructions

### 1. Database Migration

Run the migration to create all necessary tables:

```bash
node migrations/instructor-app-schema.js up
```

To rollback:

```bash
node migrations/instructor-app-schema.js down
```

### 2. Environment Variables

Ensure your `.env` file contains:

```env
# Database
DB_USER=your_db_user
DB_HOST=localhost
DB_DATABASE=smartdrive
DB_PASSWORD=your_password
DB_PORT=5432

# JWT Secrets
JWT_SECRET=your-jwt-secret-key
JWT_REFRESH_SECRET=your-refresh-secret-key

# Server
PORT=3003
NODE_ENV=development
```

### 3. Create First Instructor

After migration, register the first instructor:

```bash
curl -X POST http://localhost:3003/api/v1/instructor-auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "instructor1",
    "password": "password123",
    "instructor_name": "John Smith",
    "email": "john@smartdrive.com",
    "contact_number": "1234567890"
  }'
```

### 4. Generate QR Codes for Learners

Generate QR codes for all existing learners:

```bash
curl -X POST http://localhost:3003/api/v1/qr-codes/bulk-generate \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <admin-token>"
```

### 5. Add Vehicles

Add your first vehicle:

```bash
curl -X POST http://localhost:3003/api/v1/vehicles \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <admin-token>" \
  -d '{
    "code": "CODE8",
    "plate_number": "ABC123GP",
    "current_odometer": 50000,
    "notes": "Toyota Corolla 2020"
  }'
```

## Testing

### Test Instructor Login

```bash
curl -X POST http://localhost:3003/api/v1/instructor-auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "instructor1",
    "password": "password123"
  }'
```

### Test Session Flow

1. **Start Session:**
```bash
curl -X POST http://localhost:3003/api/v1/sessions/start \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "learnerId": 1,
    "vehicleId": "<vehicle-uuid>",
    "startKm": 50000,
    "startTime": "2025-10-08T09:00:00Z"
  }'
```

2. **End Session:**
```bash
curl -X POST http://localhost:3003/api/v1/sessions/end \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "sessionId": "<session-uuid>",
    "endKm": 50025,
    "endTime": "2025-10-08T10:30:00Z",
    "notes": "Good progress"
  }'
```

## Security Features

1. **JWT Authentication** - Access tokens expire in 24h, refresh tokens in 7 days
2. **Rate Limiting** - 100 requests per 15 minutes, 50 for auth endpoints
3. **Role-Based Access Control** - Instructor, Admin, Learner roles
4. **Audit Logging** - All critical actions logged with user, IP, and timestamp
5. **Password Hashing** - bcrypt with 10 rounds
6. **Input Validation** - All inputs validated before processing

## Mobile App Integration

### Authentication Flow

1. User enters credentials on tablet
2. App calls `/api/v1/instructor-auth/login`
3. Store `accessToken` in secure storage
4. Store `refreshToken` in encrypted storage
5. Include `Authorization: Bearer <token>` in all requests
6. Use refresh token when access token expires

### Offline Sync Strategy

1. **On App Start:**
   - Call `/api/v1/sync/pull?since=<last-sync>`
   - Store data in local SQLite
   
2. **During Use:**
   - Save all changes to local SQLite
   - Mark records with `client_id` (UUID)
   
3. **On Network Available:**
   - Call `/api/v1/sync/push` with local changes
   - Server returns `client_id` → `server_id` mappings
   - Update local SQLite with server IDs

4. **Conflict Resolution:**
   - Last write wins for most fields
   - Session data from device is authoritative

## Monitoring & Logs

- **Application Logs**: Check `logs/debug.log`
- **Error Logs**: Check `logs/error.log`
- **Audit Logs**: Query `audit_logs` table
- **Health Check**: `GET /api/health`

## Performance Considerations

- Database indexes on frequently queried fields
- Rate limiting to prevent abuse
- Connection pooling (max 20 connections)
- Efficient JSON storage for flexible data
- Pagination on list endpoints (default limit: 50)

## Future Enhancements (v2)

- [ ] Real-time updates via WebSockets
- [ ] Image upload for odometer photos
- [ ] OCR for automatic odometer reading
- [ ] Advanced analytics dashboard
- [ ] GPS route tracking
- [ ] Automated backup/restore
- [ ] Multi-language support

## Support

For issues or questions, contact the development team.

---

**Built with:** Node.js, Express, PostgreSQL, JWT, bcrypt  
**Mobile Client:** React Native, SQLite, Expo  
**Admin Dashboard:** React, Tailwind CSS

