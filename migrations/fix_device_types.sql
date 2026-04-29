-- Fix device_type for existing sessions based on deviceId pattern
-- If deviceId contains "admin", set device_type to 'admin', otherwise 'client'

UPDATE active_sessions
SET device_type = CASE 
    WHEN LOWER(device_id) LIKE '%admin%' THEN 'admin'
    ELSE 'client'
END,
updated_at = CURRENT_TIMESTAMP
WHERE device_type IS NULL 
   OR (LOWER(device_id) LIKE '%admin%' AND device_type != 'admin')
   OR (LOWER(device_id) NOT LIKE '%admin%' AND device_type != 'client');

