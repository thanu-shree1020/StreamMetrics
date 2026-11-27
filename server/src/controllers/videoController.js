const path = require('path');
const fs = require('fs');
const db = require('../config/db');

// Helper to resolve video file path on disk
function resolveFilePath(relativePath) {
  if (!relativePath) return null;
  // If starts with /uploads/
  const cleanPath = relativePath.startsWith('/') ? relativePath.substring(1) : relativePath;
  const uploadsPrefix = 'uploads/';
  const fullPath = (process.env.VERCEL || process.env.NETLIFY) && cleanPath.startsWith(uploadsPrefix)
    ? path.join('/tmp', 'streammetrics-uploads', cleanPath.substring(uploadsPrefix.length))
    : path.join(__dirname, '../../', cleanPath);
  return fs.existsSync(fullPath) ? fullPath : null;
}

function recordStreamBytes(fileStream, res, videoId, sessionId) {
  if (!sessionId) return;

  let transferredBytes = 0;
  let recorded = false;
  fileStream.on('data', chunk => { transferredBytes += chunk.length; });

  const persistTransferredBytes = () => {
    if (recorded) return;
    recorded = true;
    if (transferredBytes > 0) {
      db.query(
        'UPDATE watch_sessions SET transferred_bytes = transferred_bytes + ? WHERE session_id = ? AND video_id = ?',
        [transferredBytes, sessionId, videoId]
      ).catch(err => console.error('Failed to record streamed bytes:', err));
    }
  };

  res.once('finish', persistTransferredBytes);
  res.once('close', persistTransferredBytes);
}

// 1. GET /api/videos - List published videos with filters and pagination
async function getVideos(req, res) {
  try {
    const {
      category,
      genre,
      language,
      year,
      rating,
      sort = 'trending',
      page = 1,
      limit = 20,
      featured,
      search
    } = req.query;

    const offset = (parseInt(page, 10) - 1) * parseInt(limit, 10);
    const params = [];
    const conditions = ["v.status = 'published'"];

    if (category) {
      if (!isNaN(category)) {
        conditions.push("v.category_id = ?");
        params.push(parseInt(category, 10));
      } else {
        conditions.push("c.slug = ?");
        params.push(category);
      }
    }

    if (genre) {
      conditions.push("JSON_CONTAINS(v.genres, ?)");
      params.push(JSON.stringify(genre));
    }

    if (language) {
      conditions.push("v.language = ?");
      params.push(language);
    }

    if (year) {
      conditions.push("v.release_year = ?");
      params.push(parseInt(year, 10));
    }

    if (featured === 'true' || featured === '1') {
      conditions.push("v.is_featured = 1");
    }

    if (search) {
      conditions.push("(v.title LIKE ? OR v.description LIKE ? OR v.tags LIKE ?)");
      const term = `%${search}%`;
      params.push(term, term, term);
    }

    // Determine sorting
    let orderBy = 'v.created_at DESC';
    if (sort === 'newest') orderBy = 'v.created_at DESC';
    else if (sort === 'rating') orderBy = 'avg_rating DESC, total_ratings DESC';
    else if (sort === 'popular') orderBy = 'total_views DESC';
    else if (sort === 'trending') orderBy = 'trending_score DESC, total_views DESC';

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countQuery = `
      SELECT COUNT(DISTINCT v.id) as total
      FROM videos v
      LEFT JOIN categories c ON v.category_id = c.id
      ${whereClause}
    `;
    const [countResult] = await db.query(countQuery, params);
    const total = countResult[0].total;

    const videosQuery = `
      SELECT 
        v.id,
        v.title,
        v.synopsis,
        v.category_id,
        c.name as category_name,
        c.slug as category_slug,
        v.genres,
        v.language,
        v.release_year,
        v.duration_seconds,
        v.age_suitability,
        v.tags,
        v.is_featured,
        v.resolution,
        v.bitrate_kbps,
        v.poster_path,
        v.thumbnail_path,
        v.created_at,
        COALESCE(AVG(r.rating), 0) as avg_rating,
        COUNT(DISTINCT r.id) as total_ratings,
        (SELECT COALESCE(SUM(ws.view_counted), 0) FROM watch_sessions ws WHERE ws.video_id = v.id) as total_views,
        -- Calculate real trending score: views * 1.5 + avg_rating * 10 + likes * 2
        ((SELECT COALESCE(SUM(ws.view_counted), 0) FROM watch_sessions ws WHERE ws.video_id = v.id) * 1.5 + COALESCE(AVG(r.rating), 0) * 10 + SUM(CASE WHEN r.is_like = 1 THEN 1 ELSE 0 END) * 2) as trending_score
      FROM videos v
      LEFT JOIN categories c ON v.category_id = c.id
      LEFT JOIN ratings r ON v.id = r.video_id
      ${whereClause}
      GROUP BY v.id, c.name, c.slug
      ${rating ? `HAVING avg_rating >= ${parseFloat(rating)}` : ''}
      ORDER BY ${orderBy}
      LIMIT ? OFFSET ?
    `;

    const queryParams = [...params, parseInt(limit, 10), parseInt(offset, 10)];
    const [rows] = await db.query(videosQuery, queryParams);

    // Format genres JSON if needed
    const formattedRows = rows.map(v => ({
      ...v,
      avg_rating: parseFloat(parseFloat(v.avg_rating).toFixed(1)),
      genres: typeof v.genres === 'string' ? JSON.parse(v.genres || '[]') : (v.genres || [])
    }));

    return res.json({
      success: true,
      data: formattedRows,
      pagination: {
        total,
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
        pages: Math.ceil(total / parseInt(limit, 10))
      }
    });
  } catch (err) {
    console.error('getVideos error:', err);
    return res.status(500).json({ success: false, message: 'Failed to retrieve videos.' });
  }
}

// 2. GET /api/videos/:id - CONTENT ANALYSIS PAGE - Deep Pre-watch Metrics
async function getVideoById(req, res) {
  try {
    const videoId = parseInt(req.params.id, 10);
    const userId = req.user ? req.user.id : null;

    // Fetch video core info
    const [videoRows] = await db.query(`
      SELECT 
        v.*,
        c.name as category_name,
        c.slug as category_slug
      FROM videos v
      LEFT JOIN categories c ON v.category_id = c.id
      WHERE v.id = ?
    `, [videoId]);

    if (videoRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Video not found.' });
    }

    const video = videoRows[0];

    // Check published status if not admin
    if (video.status !== 'published' && (!req.user || req.user.role !== 'admin')) {
      return res.status(403).json({ success: false, message: 'This video is not yet published.' });
    }

    // Parse genres
    video.genres = typeof video.genres === 'string' ? JSON.parse(video.genres || '[]') : (video.genres || []);

    // 1. Ratings & Likes Statistics
    const [ratingStats] = await db.query(`
      SELECT 
        COUNT(id) as total_ratings,
        COALESCE(AVG(rating), 0) as avg_rating,
        SUM(CASE WHEN is_like = 1 THEN 1 ELSE 0 END) as likes_count,
        SUM(CASE WHEN is_like = 0 THEN 1 ELSE 0 END) as dislikes_count
      FROM ratings
      WHERE video_id = ?
    `, [videoId]);

    const totalRatings = ratingStats[0].total_ratings || 0;
    const avgRating = parseFloat(parseFloat(ratingStats[0].avg_rating).toFixed(1));
    const likesCount = ratingStats[0].likes_count || 0;
    const dislikesCount = ratingStats[0].dislikes_count || 0;

    // Rating distribution (1 to 5 stars)
    const [distRows] = await db.query(`
      SELECT rating, COUNT(*) as count
      FROM ratings
      WHERE video_id = ?
      GROUP BY rating
    `, [videoId]);

    const ratingDistribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    distRows.forEach(r => {
      ratingDistribution[r.rating] = r.count;
    });

    const ratingPercentages = {};
    for (let star = 1; star <= 5; star++) {
      ratingPercentages[star] = totalRatings > 0 
        ? Math.round((ratingDistribution[star] / totalRatings) * 100) 
        : 0;
    }

    // 2. Viewership & Session Statistics
    const [sessionStats] = await db.query(`
      SELECT 
        COALESCE(SUM(view_counted), 0) as total_views,
        COUNT(DISTINCT CASE WHEN view_counted = 1 THEN COALESCE(user_id, session_id) END) as unique_viewers,
        COALESCE(SUM(watch_duration_seconds), 0) as total_watch_duration_seconds,
        COALESCE(AVG(watch_duration_seconds), 0) as avg_watch_duration_seconds,
        SUM(CASE WHEN completion_status = 1 AND view_counted = 1 THEN 1 ELSE 0 END) as completed_sessions,
        COALESCE(SUM(transferred_bytes), 0) as total_transferred_bytes
      FROM watch_sessions
      WHERE video_id = ?
    `, [videoId]);

    const totalViews = sessionStats[0].total_views || 0;
    const uniqueViewers = sessionStats[0].unique_viewers || 0;
    const totalWatchDuration = sessionStats[0].total_watch_duration_seconds || 0;
    const avgWatchDuration = Math.round(sessionStats[0].avg_watch_duration_seconds || 0);
    const completedSessions = sessionStats[0].completed_sessions || 0;
    const completionRate = totalViews > 0 
      ? parseFloat(((completedSessions / totalViews) * 100).toFixed(1)) 
      : 0;

    // 3. User Specific States (if logged in)
    let userState = {
      user_rating: null,
      is_like: null,
      is_in_watchlist: false,
      last_position_seconds: 0,
      completion_percentage: 0
    };

    if (userId) {
      const [userRatingRow] = await db.query(
        'SELECT rating, is_like FROM ratings WHERE video_id = ? AND user_id = ?',
        [videoId, userId]
      );
      if (userRatingRow.length > 0) {
        userState.user_rating = userRatingRow[0].rating;
        userState.is_like = userRatingRow[0].is_like;
      }

      const [watchlistRow] = await db.query(
        'SELECT id FROM watchlist WHERE video_id = ? AND user_id = ?',
        [videoId, userId]
      );
      userState.is_in_watchlist = watchlistRow.length > 0;

      const [historyRow] = await db.query(
        'SELECT last_position_seconds, completion_percentage FROM watch_history WHERE video_id = ? AND user_id = ?',
        [videoId, userId]
      );
      if (historyRow.length > 0) {
        userState.last_position_seconds = historyRow[0].last_position_seconds;
        userState.completion_percentage = parseFloat(historyRow[0].completion_percentage);
      }
    }

    // 4. Data Usage Estimator Calculations (clearly documented bitrate-based estimates)
    // Formula: Data in MB = (bitrate_kbps * duration_seconds) / (8 * 1024)
    const duration = video.duration_seconds || 600;
    const qualityEstimates = {
      '360p (Data Saver)': {
        bitrate_kbps: 450,
        estimated_mb: Math.round((450 * duration) / (8 * 1024) * 10) / 10,
        bandwidth_description: 'Low bandwidth, optimized for mobile networks'
      },
      '480p (Standard Definition)': {
        bitrate_kbps: 900,
        estimated_mb: Math.round((900 * duration) / (8 * 1024) * 10) / 10,
        bandwidth_description: 'Clean SD streaming with modest data consumption'
      },
      '720p (High Definition)': {
        bitrate_kbps: 2500,
        estimated_mb: Math.round((2500 * duration) / (8 * 1024) * 10) / 10,
        bandwidth_description: 'Crisp HD quality suitable for laptops and tablets'
      },
      '1080p (Full HD)': {
        bitrate_kbps: 4800,
        estimated_mb: Math.round((4800 * duration) / (8 * 1024) * 10) / 10,
        bandwidth_description: 'Crystal clear Full HD cinema experience'
      },
      '4K UHD (Ultra High Definition)': {
        bitrate_kbps: 12000,
        estimated_mb: Math.round((12000 * duration) / (8 * 1024) * 10) / 10,
        bandwidth_description: 'Highest fidelity HDR bitstream for large screens'
      }
    };

    // 5. Approved Viewer Reviews
    const [reviews] = await db.query(`
      SELECT 
        rev.id,
        rev.review_text,
        rev.created_at,
        u.id as user_id,
        u.name as user_name,
        u.avatar as user_avatar,
        COALESCE(r.rating, null) as user_rating
      FROM reviews rev
      JOIN users u ON rev.user_id = u.id
      LEFT JOIN ratings r ON rev.video_id = r.video_id AND rev.user_id = r.user_id
      WHERE rev.video_id = ? AND rev.is_approved = 1
      ORDER BY rev.created_at DESC
      LIMIT 10
    `, [videoId]);

    // 6. Recommended Similar Content
    const [recommended] = await db.query(`
      SELECT 
        v.id,
        v.title,
        v.synopsis,
        v.duration_seconds,
        v.resolution,
        v.poster_path,
        v.thumbnail_path,
        c.name as category_name,
        COALESCE(AVG(r.rating), 0) as avg_rating
      FROM videos v
      LEFT JOIN categories c ON v.category_id = c.id
      LEFT JOIN ratings r ON v.id = r.video_id
      WHERE v.id != ? AND v.status = 'published' AND (v.category_id = ? OR v.is_featured = 1)
      GROUP BY v.id, c.name
      ORDER BY v.is_featured DESC, avg_rating DESC
      LIMIT 6
    `, [videoId, video.category_id]);

    const formattedRecommended = recommended.map(item => ({
      ...item,
      avg_rating: parseFloat(parseFloat(item.avg_rating).toFixed(1))
    }));

    return res.json({
      success: true,
      video: {
        ...video,
        stream_url: `/api/videos/${video.id}/stream`,
        preview_url: `/api/videos/${video.id}/preview`,
        stats: {
          avg_rating: avgRating,
          total_ratings: totalRatings,
          likes_count: likesCount,
          dislikes_count: dislikesCount,
          rating_distribution: ratingDistribution,
          rating_percentages: ratingPercentages,
          total_views: totalViews,
          unique_viewers: uniqueViewers,
          total_watch_hours: parseFloat((totalWatchDuration / 3600).toFixed(2)),
          avg_watch_duration_seconds: avgWatchDuration,
          completion_rate: completionRate,
          popularity_score: Math.min(100, Math.round(totalViews * 2 + avgRating * 15 + likesCount * 3))
        },
        user_state: userState,
        quality_estimates: qualityEstimates,
        reviews,
        recommended: formattedRecommended
      }
    });
  } catch (err) {
    console.error('getVideoById error:', err);
    return res.status(500).json({ success: false, message: 'Failed to retrieve video details.' });
  }
}

// 3. GET /api/videos/search - Search videos
async function searchVideos(req, res) {
  try {
    const { q = '' } = req.query;
    if (!q.trim()) {
      return res.json({ success: true, data: [] });
    }

    const term = `%${q.trim()}%`;
    const [rows] = await db.query(`
      SELECT 
        v.id,
        v.title,
        v.synopsis,
        v.poster_path,
        v.thumbnail_path,
        v.duration_seconds,
        v.release_year,
        c.name as category_name
      FROM videos v
      LEFT JOIN categories c ON v.category_id = c.id
      WHERE v.status = 'published' AND (
        v.title LIKE ? OR 
        v.synopsis LIKE ? OR 
        v.description LIKE ? OR 
        v.tags LIKE ?
      )
      LIMIT 10
    `, [term, term, term, term]);

    return res.json({ success: true, data: rows });
  } catch (err) {
    console.error('searchVideos error:', err);
    return res.status(500).json({ success: false, message: 'Search failed.' });
  }
}

// 4. GET /api/videos/:id/stream - HTTP RANGE REQUEST VIDEO STREAMING (Full Video)
async function streamVideo(req, res) {
  try {
    const videoId = parseInt(req.params.id, 10);
    const sessionId = req.query.sessionId;

    if (!Number.isInteger(videoId) || videoId < 1) {
      return res.status(400).json({ success: false, message: 'Invalid video ID.' });
    }

    if (sessionId) {
      const [sessionRows] = await db.query(
        'SELECT video_id FROM watch_sessions WHERE session_id = ?',
        [sessionId]
      );
      if (!sessionRows.length || sessionRows[0].video_id !== videoId) {
        return res.status(400).json({ success: false, message: 'Invalid watch session for this video.' });
      }
    }

    const [rows] = await db.query('SELECT full_video_path, status, duration_seconds FROM videos WHERE id = ?', [videoId]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Video not found.' });
    }

    const video = rows[0];
    const filePath = resolveFilePath(video.full_video_path);

    if (!filePath) {
      return res.status(404).json({ success: false, message: 'Video file not found on server.' });
    }

    const stat = fs.statSync(filePath);
    const fileSize = stat.size;
    const range = req.headers.range;

    if (range) {
      // Parse Range Header e.g. "bytes=0-" or "bytes=1024-2048"
      const parts = range.replace(/bytes=/, "").split("-");
      const start = parseInt(parts[0], 10);
      // Chunk size of 1.5MB for progressive streaming
      const CHUNK_SIZE = 1.5 * 1024 * 1024;
      const requestedEnd = parts[1] ? parseInt(parts[1], 10) : Math.min(start + CHUNK_SIZE, fileSize - 1);
      const end = Math.min(requestedEnd, fileSize - 1);

      if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || start >= fileSize || end < start) {
        res.status(416).set('Content-Range', `bytes */${fileSize}`);
        return res.end();
      }

      const contentLength = end - start + 1;
      const fileStream = fs.createReadStream(filePath, { start, end });

      const headers = {
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': contentLength,
        'Content-Type': 'video/mp4',
        'Cache-Control': 'no-cache'
      };

      res.writeHead(206, headers);
      recordStreamBytes(fileStream, res, videoId, sessionId);
      fileStream.pipe(res);
    } else {
      // Normal full stream response (for clients not requesting range)
      const headers = {
        'Content-Length': fileSize,
        'Content-Type': 'video/mp4',
        'Accept-Ranges': 'bytes'
      };
      res.writeHead(200, headers);
      const fileStream = fs.createReadStream(filePath);
      recordStreamBytes(fileStream, res, videoId, sessionId);
      fileStream.pipe(res);
    }
  } catch (err) {
    console.error('streamVideo error:', err);
    if (!res.headersSent) {
      return res.status(500).json({ success: false, message: 'Streaming error occurred.' });
    }
  }
}

// 5. GET /api/videos/:id/preview - HTTP RANGE STREAMING (Preview/Trailer Video)
async function streamPreview(req, res) {
  try {
    const videoId = parseInt(req.params.id, 10);

    const [rows] = await db.query('SELECT preview_video_path, full_video_path FROM videos WHERE id = ?', [videoId]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Video not found.' });
    }

    // Try preview video path first; fallback to full video if preview was not provided
    let filePath = resolveFilePath(rows[0].preview_video_path);
    if (!filePath) {
      filePath = resolveFilePath(rows[0].full_video_path);
    }

    if (!filePath) {
      return res.status(404).json({ success: false, message: 'Preview video file not found.' });
    }

    const stat = fs.statSync(filePath);
    const fileSize = stat.size;
    const range = req.headers.range;

    if (range) {
      const parts = range.replace(/bytes=/, "").split("-");
      const start = parseInt(parts[0], 10);
      const CHUNK_SIZE = 1 * 1024 * 1024;
      const end = parts[1] ? parseInt(parts[1], 10) : Math.min(start + CHUNK_SIZE, fileSize - 1);

      if (start >= fileSize) {
        res.status(416).set('Content-Range', `bytes */${fileSize}`);
        return res.end();
      }

      const contentLength = end - start + 1;
      const fileStream = fs.createReadStream(filePath, { start, end });

      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': contentLength,
        'Content-Type': 'video/mp4'
      });
      fileStream.pipe(res);
    } else {
      res.writeHead(200, {
        'Content-Length': fileSize,
        'Content-Type': 'video/mp4',
        'Accept-Ranges': 'bytes'
      });
      fs.createReadStream(filePath).pipe(res);
    }
  } catch (err) {
    console.error('streamPreview error:', err);
    if (!res.headersSent) {
      return res.status(500).json({ success: false, message: 'Preview streaming error occurred.' });
    }
  }
}

// 6. GET /api/videos/:id/analytics - Specific Video Retention & Drop-off curve
async function getVideoAnalytics(req, res) {
  try {
    const videoId = parseInt(req.params.id, 10);

    const [videoRows] = await db.query('SELECT duration_seconds, title FROM videos WHERE id = ?', [videoId]);
    if (videoRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Video not found.' });
    }

    const duration = videoRows[0].duration_seconds || 600;

    // Drop-off retention curve by 10% interval buckets
    // Count how many sessions reached at least X percent
    const [sessions] = await db.query(
      'SELECT max_position_seconds FROM watch_sessions WHERE video_id = ?',
      [videoId]
    );

    const totalSessions = sessions.length;
    const retentionData = [];

    for (let percent = 0; percent <= 100; percent += 10) {
      const thresholdSeconds = (percent / 100) * duration;
      const reachingCount = sessions.filter(s => s.max_position_seconds >= thresholdSeconds).length;
      const retentionRate = totalSessions > 0 ? Math.round((reachingCount / totalSessions) * 100) : (percent === 0 ? 100 : 0);
      retentionData.push({
        interval: `${percent}%`,
        timestamp_seconds: Math.round(thresholdSeconds),
        viewers: reachingCount,
        retention_rate: retentionRate
      });
    }

    return res.json({
      success: true,
      data: {
        title: videoRows[0].title,
        duration_seconds: duration,
        total_sessions: totalSessions,
        retention: retentionData
      }
    });
  } catch (err) {
    console.error('getVideoAnalytics error:', err);
    return res.status(500).json({ success: false, message: 'Failed to retrieve video analytics.' });
  }
}

module.exports = {
  getVideos,
  getVideoById,
  searchVideos,
  streamVideo,
  streamPreview,
  getVideoAnalytics
};
