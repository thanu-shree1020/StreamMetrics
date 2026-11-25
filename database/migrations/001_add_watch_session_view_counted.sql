-- Add an idempotent marker for views that reach the playback threshold.
-- Historical sessions with at least 10 seconds of recorded playback are retained as views.
ALTER TABLE watch_sessions
    ADD COLUMN view_counted TINYINT(1) NOT NULL DEFAULT 0 AFTER completion_status;

UPDATE watch_sessions
SET view_counted = 1
WHERE watch_duration_seconds >= 10
  AND playback_errors = 0;
