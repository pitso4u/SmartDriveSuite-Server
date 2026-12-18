-- migration: add_audit_columns_to_questions.sql
-- Run this once against your SmartDriveSuite database.
-- Safe to run multiple times (uses IF NOT EXISTS).

ALTER TABLE questions
  ADD COLUMN IF NOT EXISTS audit_status  VARCHAR(20) DEFAULT 'needs_review',
  ADD COLUMN IF NOT EXISTS audit_issues  TEXT[]      DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS audit_notes   TEXT        DEFAULT '',
  ADD COLUMN IF NOT EXISTS audited_at    TIMESTAMP;

-- Optional: add an index for fast filtering by status
CREATE INDEX IF NOT EXISTS idx_questions_audit_status ON questions (audit_status);

-- Verify
SELECT
  COUNT(*)                                                        AS total,
  COUNT(*) FILTER (WHERE audit_status = 'needs_review')          AS needs_review,
  COUNT(*) FILTER (WHERE audit_status = 'fixed')                 AS fixed,
  COUNT(*) FILTER (WHERE audit_status = 'invalid')               AS invalid,
  COUNT(*) FILTER (WHERE audit_status = 'needs_image')           AS needs_image,
  COUNT(*) FILTER (WHERE audit_status = 'ok')                    AS ok
FROM questions;
