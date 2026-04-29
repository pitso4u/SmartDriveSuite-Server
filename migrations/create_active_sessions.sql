-- Create active_sessions table to track connected users and their devices
-- This table stores session information for both client tablets and admin apps

CREATE TABLE IF NOT EXISTS active_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username VARCHAR(255) NOT NULL,
    device_id VARCHAR(255) NOT NULL,
    device_type VARCHAR(50) NOT NULL CHECK (device_type IN ('client', 'admin')),
    login_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    last_seen TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    is_online BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_active_sessions_username ON active_sessions(username);
CREATE INDEX IF NOT EXISTS idx_active_sessions_device_id ON active_sessions(device_id);
CREATE INDEX IF NOT EXISTS idx_active_sessions_device_type ON active_sessions(device_type);
CREATE INDEX IF NOT EXISTS idx_active_sessions_is_online ON active_sessions(is_online);
CREATE INDEX IF NOT EXISTS idx_active_sessions_last_seen ON active_sessions(last_seen);

-- Create unique constraint on username + device_id to prevent duplicate sessions
CREATE UNIQUE INDEX IF NOT EXISTS idx_active_sessions_username_device_unique 
ON active_sessions(username, device_id) 
WHERE is_online = true;

-- Add comment to document the table purpose
COMMENT ON TABLE active_sessions IS 'Tracks active user sessions with device information for both client tablets and admin apps';

