const path = require('path');
const fs = require('fs');
const db = require('../config/db');

// Helper to calculate date condition
function getDateCondition(filter = '30d', startDate, endDate, dateColumn = 'created_at') {
  if (filter === 'today') {
    return `DATE(${dateColumn}) = CURDATE()`;
  } else if (filter === '7d') {
    return `${dateColumn} >= DATE_SUB(NOW(), INTERVAL 7 DAY)`;
  } else if (filter === '30d') {
    return `${dateColumn} >= DATE_SUB(NOW(), INTERVAL 30 DAY)`;
  } else if (filter === '90d') {
    return `${dateColumn} >= DATE_SUB(NOW(), INTERVAL 90 DAY)`;
  } else if (filter === 'custom' && startDate && endDate) {
    return `${dateColumn} BETWEEN '${startDate} 00:00:00' AND '${endDate} 23:59:59'`;
  }
  return '1=1';
}

// 1. GET /api/admin/dashboard - Live KPI cards and charts
async function getDashboardOverview(req, res) {
  try {
    const { filter = '30d', startDate, endDate } = req.query;
    const sessionDateCond = getDateCondition(filter, startDate, endDate, 'ws.created_at');
    const userDateCond = getDateCondition(filter, startDate, endDate, 'created_at');

    // 1. Video Counts
    const [videoCounts] = await db.query(`
      SELECT 
        COUNT(*) as total_videos,
        SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END) as published_videos,
        SUM(CASE WHEN status = 'draft' THEN 1 ELSE 0 END) as draft_videos,
        SUM(CASE WHEN status = 'unpublished' THEN 1 ELSE 0 END) as unpublished_videos
      FROM videos
    `);

    // 2. User Counts
    const [userCounts] = await db.query(`
      SELECT 
        COUNT(*) as total_users,
        SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) as active_users,
        SUM(CASE WHEN ${userDateCond} THEN 1 ELSE 0 END) as new_users_in_period
      FROM users
      WHERE role = 'user'
    `);

    // 3. Viewership & Bandwidth KPI in date filter
    const [sessionKPI] = await db.query(`
      SELECT 
        COALESCE(SUM(ws.view_counted), 0) as total_views,
        COUNT(DISTINCT CASE WHEN ws.view_counted = 1 THEN COALESCE(ws.user_id, ws.session_id) END) as unique_viewers,
        COALESCE(SUM(ws.watch_duration_seconds), 0) as total_watch_seconds,
        COALESCE(AVG(ws.watch_duration_seconds), 0) as avg_watch_seconds,
        COALESCE(SUM(ws.transferred_bytes), 0) as total_transferred_bytes,
        SUM(CASE WHEN ws.playback_errors = 0 AND ws.view_counted = 1 THEN 1 ELSE 0 END) as successful_sessions,
        SUM(CASE WHEN ws.playback_errors > 0 THEN 1 ELSE 0 END) as failed_sessions,
        SUM(CASE WHEN ws.completion_status = 1 AND ws.view_counted = 1 THEN 1 ELSE 0 END) as completed_sessions,
        COALESCE(AVG(ws.startup_time_ms), 0) as avg_startup_ms
      FROM watch_sessions ws
      WHERE ${sessionDateCond}
    `);

    // 4. Platform Average Rating
    const [ratingAvg] = await db.query(`
      SELECT 
        COALESCE(AVG(rating), 0) as avg_rating,
        COUNT(id) as total_ratings
      FROM ratings
    `);

    const kpi = sessionKPI[0];
    const totalViews = kpi.total_views || 0;
    const totalTransferredBytes = kpi.total_transferred_bytes || 0;
    const bandwidthMB = parseFloat((totalTransferredBytes / (1024 * 1024)).toFixed(2));
    const bandwidthGB = parseFloat((totalTransferredBytes / (1024 * 1024 * 1024)).toFixed(3));
    const successRate = totalViews > 0 
      ? parseFloat(((kpi.successful_sessions / totalViews) * 100).toFixed(1)) 
      : 100;
    const completionRate = totalViews > 0
      ? parseFloat(((kpi.completed_sessions / totalViews) * 100).toFixed(1))
      : 0;

    // 5. Daily Views Chart (Last 14 days or in filter)
    const [dailyViews] = await db.query(`
      SELECT 
        DATE(ws.created_at) as date,
        COALESCE(SUM(ws.view_counted), 0) as views,
        ROUND(SUM(ws.transferred_bytes) / (1024 * 1024), 2) as bandwidth_mb
      FROM watch_sessions ws
      WHERE ${sessionDateCond}
      GROUP BY DATE(ws.created_at)
      ORDER BY date ASC
    `);

    // 6. User Registration Growth
    const [userGrowth] = await db.query(`
      SELECT 
        DATE(created_at) as date,
        COUNT(*) as registrations
      FROM users
      WHERE created_at >= DATE_SUB(NOW(), INTERVAL 14 DAY)
      GROUP BY DATE(created_at)
      ORDER BY date ASC
    `);

    // 7. Top-Watched Videos
    const [topVideos] = await db.query(`
      SELECT 
        v.id,
        v.title,
        v.poster_path,
        c.name as category_name,
        COALESCE(SUM(ws.view_counted), 0) as views,
        ROUND(SUM(ws.watch_duration_seconds) / 3600, 2) as watch_hours,
        ROUND(SUM(ws.transferred_bytes) / (1024 * 1024), 2) as bandwidth_mb
      FROM videos v
      LEFT JOIN categories c ON v.category_id = c.id
      JOIN watch_sessions ws ON v.id = ws.video_id
      GROUP BY v.id, c.name
      ORDER BY views DESC
      LIMIT 5
    `);

    // 8. Top-Rated Videos
    const [topRated] = await db.query(`
      SELECT 
        v.id,
        v.title,
        v.poster_path,
        c.name as category_name,
        ROUND(AVG(r.rating), 1) as avg_rating,
        COUNT(r.id) as total_ratings
      FROM videos v
      LEFT JOIN categories c ON v.category_id = c.id
      JOIN ratings r ON v.id = r.video_id
      GROUP BY v.id, c.name
      HAVING total_ratings >= 1
      ORDER BY avg_rating DESC, total_ratings DESC
      LIMIT 5
    `);

    // 9. Category Popularity
    const [categoryPopularity] = await db.query(`
      SELECT 
        c.name as category,
        COALESCE(SUM(ws.view_counted), 0) as views,
        ROUND(SUM(ws.watch_duration_seconds) / 3600, 2) as watch_hours
      FROM categories c
      JOIN videos v ON c.id = v.category_id
      LEFT JOIN watch_sessions ws ON v.id = ws.video_id
      GROUP BY c.id, c.name
      ORDER BY views DESC
    `);

    // 10. Rating Distribution
    const [ratingDist] = await db.query(`
      SELECT rating, COUNT(*) as count
      FROM ratings
      GROUP BY rating
      ORDER BY rating ASC
    `);

    return res.json({
      success: true,
      data: {
        kpi: {
          total_videos: videoCounts[0].total_videos || 0,
          published_videos: videoCounts[0].published_videos || 0,
          draft_videos: videoCounts[0].draft_videos || 0,
          unpublished_videos: videoCounts[0].unpublished_videos || 0,
          total_users: userCounts[0].total_users || 0,
          active_users: userCounts[0].active_users || 0,
          total_views: totalViews,
          unique_viewers: kpi.unique_viewers || 0,
          total_watch_hours: parseFloat((kpi.total_watch_seconds / 3600).toFixed(2)),
          avg_watch_duration_minutes: parseFloat((kpi.avg_watch_seconds / 60).toFixed(1)),
          bandwidth_mb: bandwidthMB,
          bandwidth_gb: bandwidthGB,
          playback_success_rate: successRate,
          completion_rate: completionRate,
          platform_avg_rating: parseFloat(parseFloat(ratingAvg[0].avg_rating).toFixed(1)),
          total_ratings_count: ratingAvg[0].total_ratings || 0,
          avg_startup_ms: Math.round(kpi.avg_startup_ms || 0)
        },
        charts: {
          daily_views: dailyViews,
          user_growth: userGrowth,
          top_videos: topVideos,
          top_rated: topRated,
          category_popularity: categoryPopularity,
          rating_distribution: ratingDist
        }
      }
    });
  } catch (err) {
    console.error('getDashboardOverview error:', err);
    return res.status(500).json({ success: false, message: 'Failed to retrieve dashboard analytics.' });
  }
}

// 2. GET /api/admin/videos - List all videos with management details
async function getContentList(req, res) {
  try {
    const { status, category, search, page = 1, limit = 20, sort = 'newest' } = req.query;
    const offset = (parseInt(page, 10) - 1) * parseInt(limit, 10);
    const conditions = [];
    const params = [];

    if (status) {
      conditions.push('v.status = ?');
      params.push(status);
    }

    if (category) {
      conditions.push('v.category_id = ?');
      params.push(parseInt(category, 10));
    }

    if (search) {
      conditions.push('(v.title LIKE ? OR v.tags LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [countRes] = await db.query(`SELECT COUNT(*) as total FROM videos v ${whereClause}`, params);
    const total = countRes[0].total;

    let orderBy = 'v.created_at DESC';
    if (sort === 'views') orderBy = 'total_views DESC';
    else if (sort === 'rating') orderBy = 'avg_rating DESC';
    else if (sort === 'title') orderBy = 'v.title ASC';

    const [rows] = await db.query(`
      SELECT 
        v.*,
        c.name as category_name,
        COALESCE(AVG(r.rating), 0) as avg_rating,
        COUNT(DISTINCT r.id) as total_ratings,
        COALESCE(MAX(ws.total_views), 0) as total_views,
        ROUND(COALESCE(MAX(ws.transferred_bytes), 0) / (1024 * 1024), 2) as bandwidth_mb
      FROM videos v
      LEFT JOIN categories c ON v.category_id = c.id
      LEFT JOIN ratings r ON v.id = r.video_id
      LEFT JOIN (
        SELECT video_id, SUM(view_counted) as total_views, SUM(transferred_bytes) as transferred_bytes
        FROM watch_sessions
        GROUP BY video_id
      ) ws ON v.id = ws.video_id
      ${whereClause}
      GROUP BY v.id, c.name
      ORDER BY ${orderBy}
      LIMIT ? OFFSET ?
    `, [...params, parseInt(limit, 10), parseInt(offset, 10)]);

    const formatted = rows.map(r => ({
      ...r,
      avg_rating: parseFloat(parseFloat(r.avg_rating).toFixed(1)),
      genres: typeof r.genres === 'string' ? JSON.parse(r.genres || '[]') : (r.genres || [])
    }));

    return res.json({
      success: true,
      data: formatted,
      pagination: {
        total,
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
        pages: Math.ceil(total / parseInt(limit, 10))
      }
    });
  } catch (err) {
    console.error('getContentList error:', err);
    return res.status(500).json({ success: false, message: 'Failed to retrieve content list.' });
  }
}

// 3. POST /api/admin/videos - Create & upload video
async function createVideo(req, res) {
  try {
    const {
      title,
      synopsis,
      description,
      category_id,
      genres,
      language = 'English',
      release_year = 2025,
      duration_seconds = 0,
      age_suitability = '13+',
      tags,
      is_featured = 0,
      status = 'draft',
      resolution = '1080p',
      bitrate_kbps = 4800
    } = req.body;

    if (!title) {
      return res.status(400).json({ success: false, message: 'Video title is required.' });
    }

    const files = req.files || {};
    let fullVideoPath = null;
    let fullVideoSize = 0;
    let previewVideoPath = null;
    let previewVideoSize = 0;
    let posterPath = null;
    let thumbnailPath = null;

    if (files.full_video && files.full_video[0]) {
      fullVideoPath = `/uploads/videos/${files.full_video[0].filename}`;
      fullVideoSize = files.full_video[0].size;
    }

    if (files.preview_video && files.preview_video[0]) {
      previewVideoPath = `/uploads/previews/${files.preview_video[0].filename}`;
      previewVideoSize = files.preview_video[0].size;
    }

    if (files.poster && files.poster[0]) {
      posterPath = `/uploads/posters/${files.poster[0].filename}`;
    }

    if (files.thumbnail && files.thumbnail[0]) {
      thumbnailPath = `/uploads/thumbnails/${files.thumbnail[0].filename}`;
    }

    // Parse genres if array or string
    let parsedGenres = [];
    if (genres) {
      try {
        parsedGenres = typeof genres === 'string' ? JSON.parse(genres) : genres;
      } catch (e) {
        parsedGenres = genres.split(',').map(s => s.trim());
      }
    }

    const [result] = await db.query(`
      INSERT INTO videos (
        title, synopsis, description, category_id, genres, language, release_year,
        duration_seconds, age_suitability, tags, is_featured, status,
        full_video_path, preview_video_path, poster_path, thumbnail_path,
        full_video_size, preview_video_size, resolution, bitrate_kbps, created_by
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?, ?, ?, ?,
        ?, ?, ?, ?, ?
      )
    `, [
      title.trim(),
      synopsis || null,
      description || null,
      category_id ? parseInt(category_id, 10) : null,
      JSON.stringify(parsedGenres),
      language,
      parseInt(release_year, 10) || 2025,
      parseInt(duration_seconds, 10) || 0,
      age_suitability,
      tags || null,
      is_featured ? 1 : 0,
      status || 'draft',
      fullVideoPath,
      previewVideoPath,
      posterPath,
      thumbnailPath,
      fullVideoSize,
      previewVideoSize,
      resolution,
      parseInt(bitrate_kbps, 10) || 4800,
      req.user.id
    ]);

    const newVideoId = result.insertId;

    if (category_id) {
      await db.query('INSERT IGNORE INTO video_categories (video_id, category_id) VALUES (?, ?)', [newVideoId, parseInt(category_id, 10)]);
    }

    return res.status(201).json({
      success: true,
      message: 'Video created successfully.',
      video_id: newVideoId
    });
  } catch (err) {
    console.error('createVideo error:', err);
    return res.status(500).json({ success: false, message: 'Failed to create video.' });
  }
}

// 4. PUT /api/admin/videos/:id - Update video details
async function updateVideo(req, res) {
  try {
    const videoId = parseInt(req.params.id, 10);
    const {
      title,
      synopsis,
      description,
      category_id,
      genres,
      language,
      release_year,
      duration_seconds,
      age_suitability,
      tags,
      is_featured,
      status,
      resolution,
      bitrate_kbps
    } = req.body;

    const [existing] = await db.query('SELECT * FROM videos WHERE id = ?', [videoId]);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Video not found.' });
    }

    const current = existing[0];
    const files = req.files || {};

    let fullVideoPath = current.full_video_path;
    let fullVideoSize = current.full_video_size;
    let previewVideoPath = current.preview_video_path;
    let previewVideoSize = current.preview_video_size;
    let posterPath = current.poster_path;
    let thumbnailPath = current.thumbnail_path;

    if (files.full_video && files.full_video[0]) {
      fullVideoPath = `/uploads/videos/${files.full_video[0].filename}`;
      fullVideoSize = files.full_video[0].size;
    }
    if (files.preview_video && files.preview_video[0]) {
      previewVideoPath = `/uploads/previews/${files.preview_video[0].filename}`;
      previewVideoSize = files.preview_video[0].size;
    }
    if (files.poster && files.poster[0]) {
      posterPath = `/uploads/posters/${files.poster[0].filename}`;
    }
    if (files.thumbnail && files.thumbnail[0]) {
      thumbnailPath = `/uploads/thumbnails/${files.thumbnail[0].filename}`;
    }

    let parsedGenres = current.genres;
    if (genres !== undefined) {
      try {
        parsedGenres = typeof genres === 'string' ? JSON.parse(genres) : genres;
      } catch (e) {
        parsedGenres = genres.split(',').map(s => s.trim());
      }
    }

    await db.query(`
      UPDATE videos SET
        title = COALESCE(?, title),
        synopsis = COALESCE(?, synopsis),
        description = COALESCE(?, description),
        category_id = COALESCE(?, category_id),
        genres = ?,
        language = COALESCE(?, language),
        release_year = COALESCE(?, release_year),
        duration_seconds = COALESCE(?, duration_seconds),
        age_suitability = COALESCE(?, age_suitability),
        tags = COALESCE(?, tags),
        is_featured = COALESCE(?, is_featured),
        status = COALESCE(?, status),
        resolution = COALESCE(?, resolution),
        bitrate_kbps = COALESCE(?, bitrate_kbps),
        full_video_path = ?,
        preview_video_path = ?,
        poster_path = ?,
        thumbnail_path = ?,
        full_video_size = ?,
        preview_video_size = ?
      WHERE id = ?
    `, [
      title || null,
      synopsis !== undefined ? synopsis : null,
      description !== undefined ? description : null,
      category_id ? parseInt(category_id, 10) : null,
      JSON.stringify(parsedGenres),
      language || null,
      release_year ? parseInt(release_year, 10) : null,
      duration_seconds ? parseInt(duration_seconds, 10) : null,
      age_suitability || null,
      tags !== undefined ? tags : null,
      is_featured !== undefined ? (is_featured ? 1 : 0) : null,
      status || null,
      resolution || null,
      bitrate_kbps ? parseInt(bitrate_kbps, 10) : null,
      fullVideoPath,
      previewVideoPath,
      posterPath,
      thumbnailPath,
      fullVideoSize,
      previewVideoSize,
      videoId
    ]);

    return res.json({ success: true, message: 'Video updated successfully.' });
  } catch (err) {
    console.error('updateVideo error:', err);
    return res.status(500).json({ success: false, message: 'Failed to update video.' });
  }
}

// 5. DELETE /api/admin/videos/:id - Delete video and media files
async function deleteVideo(req, res) {
  try {
    const videoId = parseInt(req.params.id, 10);
    const [rows] = await db.query('SELECT full_video_path, preview_video_path, poster_path, thumbnail_path FROM videos WHERE id = ?', [videoId]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Video not found.' });
    }

    const video = rows[0];

    // Safely remove files on disk if they are unique
    ['full_video_path', 'preview_video_path', 'poster_path', 'thumbnail_path'].forEach(key => {
      const p = video[key];
      if (p && !p.includes('sample_bigbuckbunny')) {
        const cleanPath = p.startsWith('/') ? p.substring(1) : p;
        const full = (process.env.VERCEL || process.env.NETLIFY) && cleanPath.startsWith('uploads/')
          ? path.join('/tmp', 'streammetrics-uploads', cleanPath.substring('uploads/'.length))
          : path.join(__dirname, '../../', cleanPath);
        if (fs.existsSync(full)) {
          try { fs.unlinkSync(full); } catch (e) {}
        }
      }
    });

    await db.query('DELETE FROM videos WHERE id = ?', [videoId]);
    return res.json({ success: true, message: 'Video deleted permanently.' });
  } catch (err) {
    console.error('deleteVideo error:', err);
    return res.status(500).json({ success: false, message: 'Failed to delete video.' });
  }
}

// 6. PUT /api/admin/videos/:id/publish - Quick publish
async function publishVideo(req, res) {
  try {
    const videoId = parseInt(req.params.id, 10);
    await db.query("UPDATE videos SET status = 'published' WHERE id = ?", [videoId]);
    return res.json({ success: true, message: 'Video published successfully.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to publish video.' });
  }
}

// 7. PUT /api/admin/videos/:id/unpublish - Quick unpublish
async function unpublishVideo(req, res) {
  try {
    const videoId = parseInt(req.params.id, 10);
    await db.query("UPDATE videos SET status = 'unpublished' WHERE id = ?", [videoId]);
    return res.json({ success: true, message: 'Video unpublished.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to unpublish video.' });
  }
}

// 8. GET /api/admin/users - User management
async function getUsers(req, res) {
  try {
    const { search, role, status, page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page, 10) - 1) * parseInt(limit, 10);
    const conditions = [];
    const params = [];

    if (search) {
      conditions.push('(u.name LIKE ? OR u.email LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }
    if (role) {
      conditions.push('u.role = ?');
      params.push(role);
    }
    if (status !== undefined) {
      conditions.push('u.is_active = ?');
      params.push(parseInt(status, 10));
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [countRes] = await db.query(`SELECT COUNT(*) as total FROM users u ${whereClause}`, params);
    const total = countRes[0].total;

    const [rows] = await db.query(`
      SELECT 
        u.id,
        u.name,
        u.email,
        u.role,
        u.is_active,
        u.created_at,
        COUNT(DISTINCT ws.id) as sessions_count,
        ROUND(COALESCE(SUM(ws.watch_duration_seconds), 0) / 3600, 2) as watch_hours,
        COUNT(DISTINCT r.id) as ratings_count
      FROM users u
      LEFT JOIN watch_sessions ws ON u.id = ws.user_id
      LEFT JOIN ratings r ON u.id = r.user_id
      ${whereClause}
      GROUP BY u.id
      ORDER BY u.created_at DESC
      LIMIT ? OFFSET ?
    `, [...params, parseInt(limit, 10), parseInt(offset, 10)]);

    return res.json({
      success: true,
      data: rows,
      pagination: {
        total,
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
        pages: Math.ceil(total / parseInt(limit, 10))
      }
    });
  } catch (err) {
    console.error('getUsers error:', err);
    return res.status(500).json({ success: false, message: 'Failed to retrieve users.' });
  }
}

// 9. PUT /api/admin/users/:id/status - Activate/Deactivate user or change role
async function updateUserStatus(req, res) {
  try {
    const targetUserId = parseInt(req.params.id, 10);
    const { is_active, role } = req.body;

    // Prevent modifying self
    if (targetUserId === req.user.id && (is_active === 0 || role === 'user')) {
      return res.status(400).json({ success: false, message: 'You cannot deactivate or demote your own admin account.' });
    }

    await db.query(`
      UPDATE users SET
        is_active = COALESCE(?, is_active),
        role = COALESCE(?, role)
      WHERE id = ?
    `, [is_active !== undefined ? (is_active ? 1 : 0) : null, role || null, targetUserId]);

    return res.json({ success: true, message: 'User status updated successfully.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to update user.' });
  }
}

// 10. GET /api/admin/analytics/viewership - In-depth viewership
async function getViewershipAnalytics(req, res) {
  try {
    const { filter = '30d', startDate, endDate } = req.query;
    const dateCond = getDateCondition(filter, startDate, endDate, 'ws.created_at');

    // Aggregate summary
    const [summary] = await db.query(`
      SELECT 
        COALESCE(SUM(ws.view_counted), 0) as total_views,
        COUNT(DISTINCT CASE WHEN ws.view_counted = 1 THEN COALESCE(ws.user_id, ws.session_id) END) as unique_viewers,
        COALESCE(SUM(ws.watch_duration_seconds), 0) as total_watch_seconds,
        COALESCE(AVG(ws.watch_duration_seconds), 0) as avg_watch_seconds,
        SUM(CASE WHEN ws.completion_status = 1 AND ws.view_counted = 1 THEN 1 ELSE 0 END) as completed_sessions
      FROM watch_sessions ws
      WHERE ${dateCond}
    `);

    const s = summary[0];
    const totalViews = s.total_views || 0;
    const completedSessions = s.completed_sessions || 0;
    const completionRate = totalViews > 0 ? parseFloat(((completedSessions / totalViews) * 100).toFixed(1)) : 0;

    // Drop-off Retention curve across all sessions
    const [allSessions] = await db.query(`
      SELECT ws.max_position_seconds, v.duration_seconds
      FROM watch_sessions ws
      JOIN videos v ON ws.video_id = v.id
      WHERE ${dateCond}
    `);

    const totalAudience = allSessions.length;
    const retentionCurve = [];
    for (let pct = 0; pct <= 100; pct += 10) {
      const activeCount = allSessions.filter(item => {
        const dur = item.duration_seconds || 1;
        return (item.max_position_seconds / dur) >= (pct / 100);
      }).length;
      retentionCurve.push({
        interval: `${pct}%`,
        viewers: activeCount,
        retention_rate: totalAudience > 0 ? Math.round((activeCount / totalAudience) * 100) : (pct === 0 ? 100 : 0)
      });
    }

    // Most-Watched and Least-Watched
    const [rankedVideos] = await db.query(`
      SELECT 
        v.id,
        v.title,
        c.name as category_name,
        COALESCE(MAX(ws.total_views), 0) as total_views,
        ROUND(COALESCE(MAX(ws.watch_seconds), 0) / 3600, 2) as total_hours,
        ROUND((COALESCE(MAX(ws.completed_sessions), 0) / GREATEST(COALESCE(MAX(ws.total_views), 0), 1)) * 100, 1) as completion_rate,
        -- Documented Trending Score Formula:
        ROUND(COALESCE(MAX(ws.total_views), 0) * 1.5 + COALESCE(MAX(r.avg_rating), 0) * 12 + COALESCE(MAX(ws.completed_sessions), 0) * 3, 1) as trending_score
      FROM videos v
      LEFT JOIN categories c ON v.category_id = c.id
      LEFT JOIN (
        SELECT video_id, SUM(view_counted) as total_views,
          SUM(CASE WHEN view_counted = 1 THEN watch_duration_seconds ELSE 0 END) as watch_seconds,
          SUM(CASE WHEN completion_status = 1 AND view_counted = 1 THEN 1 ELSE 0 END) as completed_sessions
        FROM watch_sessions ws
        WHERE ${dateCond}
        GROUP BY video_id
      ) ws ON v.id = ws.video_id
      LEFT JOIN (
        SELECT video_id, AVG(rating) as avg_rating FROM ratings GROUP BY video_id
      ) r ON v.id = r.video_id
      WHERE v.status = 'published'
      GROUP BY v.id, c.name
      ORDER BY total_views DESC
    `);

    return res.json({
      success: true,
      data: {
        metrics: {
          total_views: totalViews,
          unique_viewers: s.unique_viewers || 0,
          total_watch_hours: parseFloat((s.total_watch_seconds / 3600).toFixed(2)),
          avg_watch_minutes: parseFloat((s.avg_watch_seconds / 60).toFixed(1)),
          completion_rate: completionRate
        },
        retention_curve: retentionCurve,
        ranked_videos: rankedVideos
      }
    });
  } catch (err) {
    console.error('getViewershipAnalytics error:', err);
    return res.status(500).json({ success: false, message: 'Failed to retrieve viewership analytics.' });
  }
}

// 11. GET /api/admin/analytics/bandwidth - Detailed bandwidth monitoring
async function getBandwidthAnalytics(req, res) {
  try {
    const { filter = '30d', startDate, endDate } = req.query;
    const dateCond = getDateCondition(filter, startDate, endDate, 'ws.created_at');

    // Total measured bandwidth from streaming logs
    const [totalBytesRow] = await db.query(`
      SELECT 
        COALESCE(SUM(ws.transferred_bytes), 0) as measured_bytes,
        -- Estimated bytes = sum of (duration_seconds * bitrate_kbps * 1000 / 8)
        COALESCE(SUM(ws.watch_duration_seconds * v.bitrate_kbps * 125), 0) as estimated_bytes,
        COUNT(ws.id) as total_sessions
      FROM watch_sessions ws
      JOIN videos v ON ws.video_id = v.id
      WHERE ${dateCond}
    `);

    const measuredBytes = totalBytesRow[0].measured_bytes || 0;
    const estimatedBytes = totalBytesRow[0].estimated_bytes || 0;

    const measuredMB = parseFloat((measuredBytes / (1024 * 1024)).toFixed(2));
    const measuredGB = parseFloat((measuredBytes / (1024 * 1024 * 1024)).toFixed(3));
    const estimatedMB = parseFloat((estimatedBytes / (1024 * 1024)).toFixed(2));
    const estimatedGB = parseFloat((estimatedBytes / (1024 * 1024 * 1024)).toFixed(3));

    // Daily Bandwidth Trend
    const [dailyBandwidth] = await db.query(`
      SELECT 
        DATE(ws.created_at) as date,
        ROUND(SUM(ws.transferred_bytes) / (1024 * 1024), 2) as actual_mb,
        ROUND(SUM(ws.watch_duration_seconds * v.bitrate_kbps * 125) / (1024 * 1024), 2) as estimated_mb,
        COUNT(ws.id) as sessions
      FROM watch_sessions ws
      JOIN videos v ON ws.video_id = v.id
      WHERE ${dateCond}
      GROUP BY DATE(ws.created_at)
      ORDER BY date ASC
    `);

    // Bandwidth per video
    const [videoBandwidth] = await db.query(`
      SELECT 
        v.id,
        v.title,
        v.resolution,
        v.bitrate_kbps,
        COUNT(ws.id) as sessions,
        ROUND(SUM(ws.transferred_bytes) / (1024 * 1024), 2) as transferred_mb,
        ROUND(SUM(ws.transferred_bytes) / (1024 * 1024 * 1024), 3) as transferred_gb
      FROM videos v
      JOIN watch_sessions ws ON v.id = ws.video_id
      WHERE ${dateCond}
      GROUP BY v.id
      ORDER BY transferred_mb DESC
    `);

    // Bandwidth by quality
    const [qualityBandwidth] = await db.query(`
      SELECT 
        COALESCE(ws.selected_quality, '1080p') as quality,
        COUNT(ws.id) as count,
        ROUND(SUM(ws.transferred_bytes) / (1024 * 1024), 2) as total_mb
      FROM watch_sessions ws
      WHERE ${dateCond}
      GROUP BY quality
      ORDER BY total_mb DESC
    `);

    return res.json({
      success: true,
      data: {
        summary: {
          measured_mb: measuredMB,
          measured_gb: measuredGB,
          estimated_mb: estimatedMB,
          estimated_gb: estimatedGB,
          sessions_count: totalBytesRow[0].total_sessions || 0,
          avg_bandwidth_per_session_mb: totalBytesRow[0].total_sessions > 0 
            ? parseFloat((measuredMB / totalBytesRow[0].total_sessions).toFixed(2)) 
            : 0
        },
        daily_trend: dailyBandwidth,
        by_video: videoBandwidth,
        by_quality: qualityBandwidth
      }
    });
  } catch (err) {
    console.error('getBandwidthAnalytics error:', err);
    return res.status(500).json({ success: false, message: 'Failed to retrieve bandwidth analytics.' });
  }
}

// 12. GET /api/admin/analytics/performance - Streaming QoS & Performance
async function getPerformanceAnalytics(req, res) {
  try {
    const { filter = '30d', startDate, endDate } = req.query;
    const dateCond = getDateCondition(filter, startDate, endDate, 'ws.created_at');

    const [perfRows] = await db.query(`
      SELECT 
        COUNT(ws.id) as total_sessions,
        SUM(CASE WHEN ws.playback_errors = 0 THEN 1 ELSE 0 END) as successful_sessions,
        SUM(CASE WHEN ws.playback_errors > 0 THEN 1 ELSE 0 END) as failed_sessions,
        COALESCE(AVG(ws.startup_time_ms), 0) as avg_startup_ms,
        COALESCE(SUM(ws.buffering_count), 0) as total_buffering_events,
        COALESCE(AVG(ws.buffering_duration_seconds), 0) as avg_buffering_sec,
        COALESCE(SUM(ws.playback_errors), 0) as total_errors
      FROM watch_sessions ws
      WHERE ${dateCond}
    `);

    const p = perfRows[0];
    const totalSessions = p.total_sessions || 0;
    const successRate = totalSessions > 0 ? parseFloat(((p.successful_sessions / totalSessions) * 100).toFixed(1)) : 100;
    const failureRate = totalSessions > 0 ? parseFloat(((p.failed_sessions / totalSessions) * 100).toFixed(1)) : 0;

    // Error distribution by type
    const [errorEvents] = await db.query(`
      SELECT 
        COALESCE(JSON_UNQUOTE(JSON_EXTRACT(metadata, '$.error_code')), 'MEDIA_ERR_DECODE') as error_type,
        COUNT(*) as count
      FROM stream_events
      WHERE event_type = 'error'
      GROUP BY error_type
    `);

    // Videos with most buffering / playback issues
    const [problemVideos] = await db.query(`
      SELECT 
        v.id,
        v.title,
        COUNT(ws.id) as sessions,
        SUM(ws.buffering_count) as buffering_count,
        SUM(ws.playback_errors) as errors
      FROM videos v
      JOIN watch_sessions ws ON v.id = ws.video_id
      WHERE ws.buffering_count > 0 OR ws.playback_errors > 0
      GROUP BY v.id
      ORDER BY errors DESC, buffering_count DESC
      LIMIT 10
    `);

    return res.json({
      success: true,
      data: {
        metrics: {
          total_sessions: totalSessions,
          successful_sessions: p.successful_sessions || 0,
          failed_sessions: p.failed_sessions || 0,
          playback_success_rate: successRate,
          playback_failure_rate: failureRate,
          avg_startup_time_ms: Math.round(p.avg_startup_ms || 0),
          total_buffering_events: p.total_buffering_events || 0,
          avg_buffering_duration_sec: parseFloat(parseFloat(p.avg_buffering_sec).toFixed(2)),
          total_errors: p.total_errors || 0
        },
        error_distribution: errorEvents,
        problem_videos: problemVideos
      }
    });
  } catch (err) {
    console.error('getPerformanceAnalytics error:', err);
    return res.status(500).json({ success: false, message: 'Failed to retrieve performance analytics.' });
  }
}

// 13. GET /api/admin/reports - Generate CSV reports
async function getReports(req, res) {
  try {
    const { type = 'viewership', format = 'json', filter = '30d' } = req.query;
    const dateCond = getDateCondition(filter, null, null, 'ws.created_at');

    let reportData = [];

    if (type === 'viewership') {
      const [rows] = await db.query(`
        SELECT 
          v.id as video_id,
          v.title,
          c.name as category,
          v.duration_seconds,
          COALESCE(SUM(ws.view_counted), 0) as views,
          COUNT(DISTINCT CASE WHEN ws.view_counted = 1 THEN COALESCE(ws.user_id, ws.session_id) END) as unique_viewers,
          ROUND(SUM(ws.watch_duration_seconds) / 3600, 2) as watch_hours,
          ROUND((SUM(CASE WHEN ws.completion_status = 1 AND ws.view_counted = 1 THEN 1 ELSE 0 END) / GREATEST(SUM(ws.view_counted), 1)) * 100, 1) as completion_rate_pct
        FROM videos v
        LEFT JOIN categories c ON v.category_id = c.id
        LEFT JOIN watch_sessions ws ON v.id = ws.video_id
        GROUP BY v.id, c.name
        ORDER BY views DESC
      `);
      reportData = rows;
    } else if (type === 'bandwidth') {
      const [rows] = await db.query(`
        SELECT 
          DATE(ws.created_at) as date,
          COUNT(ws.id) as total_sessions,
          ROUND(SUM(ws.transferred_bytes) / (1024 * 1024), 2) as actual_bandwidth_mb,
          ROUND(SUM(ws.transferred_bytes) / (1024 * 1024 * 1024), 3) as actual_bandwidth_gb,
          ROUND(SUM(ws.watch_duration_seconds * v.bitrate_kbps * 125) / (1024 * 1024), 2) as estimated_bandwidth_mb
        FROM watch_sessions ws
        JOIN videos v ON ws.video_id = v.id
        WHERE ${dateCond}
        GROUP BY DATE(ws.created_at)
        ORDER BY date DESC
      `);
      reportData = rows;
    } else if (type === 'performance') {
      const [rows] = await db.query(`
        SELECT 
          v.id as video_id,
          v.title,
          COUNT(ws.id) as total_attempts,
          ROUND((SUM(CASE WHEN ws.playback_errors = 0 THEN 1 ELSE 0 END) / GREATEST(COUNT(ws.id), 1)) * 100, 1) as success_rate_pct,
          ROUND(AVG(ws.startup_time_ms), 0) as avg_startup_ms,
          SUM(ws.buffering_count) as buffering_count,
          SUM(ws.playback_errors) as errors_count
        FROM videos v
        JOIN watch_sessions ws ON v.id = ws.video_id
        GROUP BY v.id
        ORDER BY total_attempts DESC
      `);
      reportData = rows;
    }

    if (format === 'csv') {
      if (reportData.length === 0) {
        return res.status(200).send('No data available for export');
      }
      const headers = Object.keys(reportData[0]).join(',');
      const rows = reportData.map(r => Object.values(r).map(val => `"${val}"`).join(','));
      const csv = [headers, ...rows].join('\n');

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=StreamMetrics_${type}_report_${Date.now()}.csv`);
      return res.send(csv);
    }

    return res.json({ success: true, type, count: reportData.length, data: reportData });
  } catch (err) {
    console.error('getReports error:', err);
    return res.status(500).json({ success: false, message: 'Failed to generate report.' });
  }
}

// 14. Categories Management
async function getCategories(req, res) {
  try {
    const [rows] = await db.query(`
      SELECT 
        c.*,
        COUNT(v.id) as video_count
      FROM categories c
      LEFT JOIN videos v ON c.id = v.category_id
      GROUP BY c.id
      ORDER BY c.name ASC
    `);
    return res.json({ success: true, data: rows });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to get categories.' });
  }
}

async function createCategory(req, res) {
  try {
    const { name, slug, description } = req.body;
    if (!name) return res.status(400).json({ success: false, message: 'Category name is required.' });

    const finalSlug = slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
    const [result] = await db.query(
      'INSERT INTO categories (name, slug, description) VALUES (?, ?, ?)',
      [name.trim(), finalSlug, description || null]
    );

    return res.status(201).json({ success: true, message: 'Category created.', category_id: result.insertId });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to create category.' });
  }
}

async function updateCategory(req, res) {
  try {
    const id = parseInt(req.params.id, 10);
    const { name, slug, description } = req.body;
    await db.query(`
      UPDATE categories SET
        name = COALESCE(?, name),
        slug = COALESCE(?, slug),
        description = COALESCE(?, description)
      WHERE id = ?
    `, [name || null, slug || null, description !== undefined ? description : null, id]);

    return res.json({ success: true, message: 'Category updated.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to update category.' });
  }
}

async function deleteCategory(req, res) {
  try {
    const id = parseInt(req.params.id, 10);
    await db.query('DELETE FROM categories WHERE id = ?', [id]);
    return res.json({ success: true, message: 'Category deleted.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to delete category.' });
  }
}

// 15. Reviews Moderation
async function getReviewsModeration(req, res) {
  try {
    const [rows] = await db.query(`
      SELECT 
        rev.id,
        rev.review_text,
        rev.is_approved,
        rev.created_at,
        v.id as video_id,
        v.title as video_title,
        u.id as user_id,
        u.name as user_name,
        r.rating
      FROM reviews rev
      JOIN videos v ON rev.video_id = v.id
      JOIN users u ON rev.user_id = u.id
      LEFT JOIN ratings r ON rev.video_id = r.video_id AND rev.user_id = r.user_id
      ORDER BY rev.created_at DESC
    `);
    return res.json({ success: true, data: rows });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to load reviews for moderation.' });
  }
}

async function updateReviewStatus(req, res) {
  try {
    const reviewId = parseInt(req.params.id, 10);
    const { is_approved } = req.body;
    await db.query('UPDATE reviews SET is_approved = ? WHERE id = ?', [is_approved ? 1 : 0, reviewId]);
    return res.json({ success: true, message: 'Review status updated.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to update review status.' });
  }
}

async function deleteReview(req, res) {
  try {
    const reviewId = parseInt(req.params.id, 10);
    await db.query('DELETE FROM reviews WHERE id = ?', [reviewId]);
    return res.json({ success: true, message: 'Review deleted.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to delete review.' });
  }
}

// 16. System Settings
async function getSettings(req, res) {
  try {
    const [rows] = await db.query('SELECT setting_key, setting_value FROM system_settings');
    const settings = {};
    rows.forEach(r => { settings[r.setting_key] = r.setting_value; });
    return res.json({ success: true, data: settings });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to load settings.' });
  }
}

async function updateSettings(req, res) {
  try {
    const settings = req.body;
    for (const [key, value] of Object.entries(settings)) {
      await db.query(`
        INSERT INTO system_settings (setting_key, setting_value)
        VALUES (?, ?)
        ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value);
      `, [key, String(value)]);
    }
    return res.json({ success: true, message: 'Settings saved successfully.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to save settings.' });
  }
}

// 17. Notifications
async function getNotifications(req, res) {
  try {
    const [rows] = await db.query('SELECT * FROM notifications ORDER BY created_at DESC LIMIT 20');
    return res.json({ success: true, data: rows });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to load notifications.' });
  }
}

async function createNotification(req, res) {
  try {
    const { title, message, type = 'info', user_id = null } = req.body;
    if (!title || !message) return res.status(400).json({ success: false, message: 'Title and message required.' });

    const [result] = await db.query(
      'INSERT INTO notifications (title, message, type, user_id) VALUES (?, ?, ?, ?)',
      [title, message, type, user_id]
    );
    return res.status(201).json({ success: true, notification_id: result.insertId });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to broadcast notification.' });
  }
}

module.exports = {
  getDashboardOverview,
  getContentList,
  createVideo,
  updateVideo,
  deleteVideo,
  publishVideo,
  unpublishVideo,
  getUsers,
  updateUserStatus,
  getViewershipAnalytics,
  getBandwidthAnalytics,
  getPerformanceAnalytics,
  getReports,
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  getReviewsModeration,
  updateReviewStatus,
  deleteReview,
  getSettings,
  updateSettings,
  getNotifications,
  createNotification
};
