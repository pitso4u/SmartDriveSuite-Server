# Server Restart Required

## Issue
The `/api/sessions/active` endpoint is returning 404 because the server needs to be restarted to load the new `sessionsRoutes.js` file.

## Solution

**Restart the server** to load the new routes:

1. Stop the current server (Ctrl+C if running in terminal)
2. Start the server again:
   ```bash
   npm start
   # or
   node server.js
   ```

## Verification

After restarting, the following endpoints should be available:

- ✅ `GET /api/sessions/active` - List all active sessions
- ✅ `POST /api/sessions/ping` - Heartbeat endpoint
- ✅ `POST /api/sessions/logout` - Mark session offline

## Database Migration

The `active_sessions` table has been created successfully. You can verify by checking:
- Table exists in database
- Migration completed without errors

## Next Steps

1. **Restart the server**
2. **Test the endpoint**: Open the Active Users page in the admin app
3. **Verify**: You should see the sessions list (may be empty initially)

The route is properly registered in `server.js` at line 142:
```javascript
app.use('/api/sessions', sessionsRoutes);
```

Once the server is restarted, the 404 error should be resolved.

