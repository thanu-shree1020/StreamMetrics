const db = require('../config/db');
const MIN_VIEW_PLAYBACK_SECONDS = Math.max(1, parseInt(process.env.MIN_VIEW_PLAYBACK_SECONDS, 10) || 10);

// POST /api/sessions/start - Initiate playback session
async function startSession(req, res) {
  try {
    const {
      session_id,
      video_id,
      selected_quality = '1080p',
      startup_time_ms = 0
    } = req.body;

    const videoId = parseInt(video_id, 10);
    if (!session_id || String(session_id).length > 100 || !Number.isInteger(videoId) || videoId < 1) {
      return res.status(400).json({ success: false, message: 'session_id and video_id are required.' });
    }

    const userId = req.user ? req.user.id : null;

    await db.query(`
      INSERT INTO watch_sessions (
        session_id, user_id, video_id, startup_time_ms, selected_quality
      ) VALUES (?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        startup_time_ms = VALUES(startup_time_ms),
        selected_quality = VALUES(selected_quality)
    `, [session_id, userId, videoId, parseInt(startup_time_ms, 10) || 0, String(selected_quality).slice(0, 20)]);

    // Log initial start stream event
    await db.query(`
      INSERT INTO stream_events (session_id, video_id, user_id, event_type, position_seconds)
      VALUES (?, ?, ?, 'start', 0)
    `, [session_id, videoId, userId]);

    return res.status(201).json({
      success: true,
      message: 'Watch session started.',
      session_id
    });
  } catch (err) {
    console.error('startSession error:', err);
    return res.status(500).json({ success: false, message: 'Failed to start session.' });
  }
}

// POST /api/sessions/:id/events - Log telemetry stream event
async function logEvent(req, res) {
  try {
    const sessionId = req.params.id;
    const {
      video_id,
      event_type,
      position_seconds = 0,
      transferred_bytes = 0,
      buffering_duration = 0,
      metadata = null
    } = req.body;

    const userId = req.user ? req.user.id : null;

    const validEvents = ['start', 'play', 'pause', 'seek', 'buffering_start', 'buffering_end', 'quality_change', 'error', 'ended', 'heartbeat'];
    if (!validEvents.includes(event_type)) {
      return res.status(400).json({ success: false, message: `Invalid event_type: ${event_type}` });
    }

    // Insert stream event
    const [sessionRows] = await db.query(`
      SELECT video_id FROM watch_sessions WHERE session_id = ?
    `, [sessionId]);
    if (!sessionRows.length) {
      return res.status(404).json({ success: false, message: 'Watch session not found.' });
    }
    const videoId = sessionRows[0].video_id;

    await db.query(`
      INSERT INTO stream_events (session_id, video_id, user_id, event_type, position_seconds, transferred_bytes, metadata)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [
      sessionId,
      videoId,
      userId,
      event_type,
      parseInt(position_seconds, 10),
      parseInt(transferred_bytes, 10),
      metadata ? JSON.stringify(metadata) : null
    ]);

    // Update session aggregates based on event
    if (event_type === 'buffering_start') {
      await db.query('UPDATE watch_sessions SET buffering_count = buffering_count + 1 WHERE session_id = ?', [sessionId]);
    } else if (event_type === 'buffering_end' && buffering_duration > 0) {
      await db.query(
        'UPDATE watch_sessions SET buffering_duration_seconds = buffering_duration_seconds + ? WHERE session_id = ?',
        [parseFloat(buffering_duration), sessionId]
      );
    } else if (event_type === 'error') {
      await db.query('UPDATE watch_sessions SET playback_errors = playback_errors + 1 WHERE session_id = ?', [sessionId]);
    }

    return res.json({ success: true });
  } catch (err) {
    console.error('logEvent error:', err);
    return res.status(500).json({ success: false, message: 'Failed to log event.' });
  }
}

// POST /api/sessions/:id/progress - Periodic heartbeat progress update
async function updateSessionProgress(req, res) {
  try {
    const sessionId = req.params.id;
    const {
      watch_duration_seconds = 0,
      current_position_seconds = 0,
      selected_quality
    } = req.body;

    await db.query(`
      UPDATE watch_sessions SET
        watch_duration_seconds = GREATEST(watch_duration_seconds, ?),
        max_position_seconds = GREATEST(max_position_seconds, ?),
        view_counted = IF(view_counted = 0 AND GREATEST(watch_duration_seconds, ?) >= ?, 1, view_counted),
        selected_quality = COALESCE(?, selected_quality)
      WHERE session_id = ?
    `, [
      Math.max(0, parseInt(watch_duration_seconds, 10) || 0),
      parseInt(current_position_seconds, 10),
      Math.max(0, parseInt(watch_duration_seconds, 10) || 0),
      MIN_VIEW_PLAYBACK_SECONDS,
      selected_quality || null,
      sessionId
    ]);

    return res.json({ success: true });
  } catch (err) {
    console.error('updateSessionProgress error:', err);
    return res.status(500).json({ success: false, message: 'Failed to update session progress.' });
  }
}

// POST /api/sessions/:id/end - Complete or terminate session
async function endSession(req, res) {
  try {
    const sessionId = req.params.id;
    const {
      watch_duration_seconds,
      max_position_seconds,
    } = req.body;

    // Get video duration to calculate completion status
    const [sessRows] = await db.query(`
      SELECT ws.video_id, v.duration_seconds
      FROM watch_sessions ws
      JOIN videos v ON ws.video_id = v.id
      WHERE ws.session_id = ?
    `, [sessionId]);

    const playedSeconds = watch_duration_seconds !== undefined ? Math.max(0, parseInt(watch_duration_seconds, 10) || 0) : 0;
    let isCompleted = 0;
    if (sessRows.length > 0) {
      const vidDuration = sessRows[0].duration_seconds || 1;
      // Completion requires 90% actual played time, so seeking alone cannot complete a view.
      if ((playedSeconds / vidDuration) >= 0.90) {
        isCompleted = 1;
      }
    }

    if (!sessRows.length) {
      return res.status(404).json({ success: false, message: 'Watch session not found.' });
    }

    await db.query(`
      UPDATE watch_sessions SET
        session_end = CURRENT_TIMESTAMP,
        watch_duration_seconds = GREATEST(watch_duration_seconds, COALESCE(?, watch_duration_seconds)),
        max_position_seconds = GREATEST(max_position_seconds, COALESCE(?, max_position_seconds)),
        view_counted = IF(view_counted = 0 AND GREATEST(watch_duration_seconds, COALESCE(?, 0)) >= ?, 1, view_counted),
        completion_status = ?
      WHERE session_id = ?
    `, [
      watch_duration_seconds !== undefined ? Math.max(0, parseInt(watch_duration_seconds, 10) || 0) : null,
      max_position_seconds !== undefined ? Math.max(0, parseInt(max_position_seconds, 10) || 0) : null,
      playedSeconds,
      MIN_VIEW_PLAYBACK_SECONDS,
      isCompleted,
      sessionId
    ]);

    return res.json({ success: true, message: 'Session closed.', completion_status: isCompleted });
  } catch (err) {
    console.error('endSession error:', err);
    return res.status(500).json({ success: false, message: 'Failed to end session.' });
  }
}

module.exports = {
  startSession,
  logEvent,
  updateSessionProgress,
  endSession
};
