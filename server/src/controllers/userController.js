const db = require('../config/db');

// GET /api/user/watchlist - List watchlist items
async function getWatchlist(req, res) {
  try {
    const userId = req.user.id;

    const [rows] = await db.query(`
      SELECT 
        w.id as watchlist_id,
        w.created_at as added_at,
        v.id,
        v.title,
        v.synopsis,
        v.poster_path,
        v.thumbnail_path,
        v.duration_seconds,
        v.resolution,
        v.release_year,
        c.name as category_name,
        COALESCE(AVG(r.rating), 0) as avg_rating
      FROM watchlist w
      JOIN videos v ON w.video_id = v.id
      LEFT JOIN categories c ON v.category_id = c.id
      LEFT JOIN ratings r ON v.id = r.video_id
      WHERE w.user_id = ? AND v.status = 'published'
      GROUP BY w.id, v.id, c.name
      ORDER BY w.created_at DESC
    `, [userId]);

    const formatted = rows.map(r => ({
      ...r,
      avg_rating: parseFloat(parseFloat(r.avg_rating).toFixed(1))
    }));

    return res.json({ success: true, data: formatted });
  } catch (err) {
    console.error('getWatchlist error:', err);
    return res.status(500).json({ success: false, message: 'Failed to retrieve watchlist.' });
  }
}

// POST /api/user/watchlist/:videoId - Add video to watchlist
async function addToWatchlist(req, res) {
  try {
    const userId = req.user.id;
    const videoId = parseInt(req.params.videoId, 10);

    await db.query(
      'INSERT IGNORE INTO watchlist (user_id, video_id) VALUES (?, ?)',
      [userId, videoId]
    );

    return res.json({ success: true, message: 'Added to watchlist.' });
  } catch (err) {
    console.error('addToWatchlist error:', err);
    return res.status(500).json({ success: false, message: 'Failed to add to watchlist.' });
  }
}

// DELETE /api/user/watchlist/:videoId - Remove video from watchlist
async function removeFromWatchlist(req, res) {
  try {
    const userId = req.user.id;
    const videoId = parseInt(req.params.videoId, 10);

    await db.query(
      'DELETE FROM watchlist WHERE user_id = ? AND video_id = ?',
      [userId, videoId]
    );

    return res.json({ success: true, message: 'Removed from watchlist.' });
  } catch (err) {
    console.error('removeFromWatchlist error:', err);
    return res.status(500).json({ success: false, message: 'Failed to remove from watchlist.' });
  }
}

// GET /api/user/watch-history - List user watch history
async function getWatchHistory(req, res) {
  try {
    const userId = req.user.id;

    const [rows] = await db.query(`
      SELECT 
        wh.id as history_id,
        wh.last_position_seconds,
        wh.max_position_seconds,
        wh.completion_percentage,
        wh.is_completed,
        wh.last_watched_at,
        v.id as video_id,
        v.title,
        v.synopsis,
        v.poster_path,
        v.thumbnail_path,
        v.duration_seconds,
        v.resolution,
        c.name as category_name
      FROM watch_history wh
      JOIN videos v ON wh.video_id = v.id
      LEFT JOIN categories c ON v.category_id = c.id
      WHERE wh.user_id = ? AND v.status = 'published'
      ORDER BY wh.last_watched_at DESC
      LIMIT 50
    `, [userId]);

    return res.json({ success: true, data: rows });
  } catch (err) {
    console.error('getWatchHistory error:', err);
    return res.status(500).json({ success: false, message: 'Failed to retrieve watch history.' });
  }
}

// PUT /api/user/progress/:videoId - Save playback progress & continue watching
async function updateProgress(req, res) {
  try {
    const userId = req.user.id;
    const videoId = parseInt(req.params.videoId, 10);
    const { position_seconds, duration_seconds } = req.body;

    const pos = Math.max(0, parseInt(position_seconds, 10) || 0);
    const dur = Math.max(1, parseInt(duration_seconds, 10) || 1);
    const percentage = Math.min(100, parseFloat(((pos / dur) * 100).toFixed(2)));
    // Threshold: 90% completion marks video as completed
    const isCompleted = percentage >= 90 ? 1 : 0;

    await db.query(`
      INSERT INTO watch_history (user_id, video_id, last_position_seconds, max_position_seconds, completion_percentage, is_completed)
      VALUES (?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        last_position_seconds = VALUES(last_position_seconds),
        max_position_seconds = GREATEST(max_position_seconds, VALUES(last_position_seconds)),
        completion_percentage = VALUES(completion_percentage),
        is_completed = CASE WHEN is_completed = 1 THEN 1 ELSE VALUES(is_completed) END,
        last_watched_at = CURRENT_TIMESTAMP
    `, [userId, videoId, pos, pos, percentage, isCompleted]);

    return res.json({
      success: true,
      data: {
        last_position_seconds: pos,
        completion_percentage: percentage,
        is_completed: isCompleted
      }
    });
  } catch (err) {
    console.error('updateProgress error:', err);
    return res.status(500).json({ success: false, message: 'Failed to update progress.' });
  }
}

module.exports = {
  getWatchlist,
  addToWatchlist,
  removeFromWatchlist,
  getWatchHistory,
  updateProgress
};
