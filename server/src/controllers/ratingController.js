const db = require('../config/db');

// POST /api/videos/:id/rating - Rate or Like/Dislike video
async function rateVideo(req, res) {
  try {
    const videoId = parseInt(req.params.id, 10);
    const userId = req.user.id;
    const { rating, is_like } = req.body;

    if (rating === undefined && is_like === undefined) {
      return res.status(400).json({ success: false, message: 'Please provide rating (1-5) or like/dislike status.' });
    }

    if (rating !== undefined && (rating < 1 || rating > 5)) {
      return res.status(400).json({ success: false, message: 'Rating must be an integer between 1 and 5.' });
    }

    // Check existing
    const [existing] = await db.query(
      'SELECT id, rating, is_like FROM ratings WHERE video_id = ? AND user_id = ?',
      [videoId, userId]
    );

    let finalRating = rating;
    let finalLike = is_like !== undefined ? (is_like === null ? null : (is_like ? 1 : 0)) : null;

    if (existing.length > 0) {
      if (finalRating === undefined) finalRating = existing[0].rating;
      if (is_like === undefined) finalLike = existing[0].is_like;

      await db.query(
        'UPDATE ratings SET rating = ?, is_like = ? WHERE id = ?',
        [finalRating, finalLike, existing[0].id]
      );
    } else {
      if (!finalRating) finalRating = 5; // default 5 if user only clicked like
      await db.query(
        'INSERT INTO ratings (video_id, user_id, rating, is_like) VALUES (?, ?, ?, ?)',
        [videoId, userId, finalRating, finalLike]
      );
    }

    // Return updated stats
    const [stats] = await db.query(`
      SELECT 
        COUNT(id) as total_ratings,
        COALESCE(AVG(rating), 0) as avg_rating,
        SUM(CASE WHEN is_like = 1 THEN 1 ELSE 0 END) as likes_count,
        SUM(CASE WHEN is_like = 0 THEN 1 ELSE 0 END) as dislikes_count
      FROM ratings WHERE video_id = ?
    `, [videoId]);

    return res.json({
      success: true,
      message: 'Rating saved successfully.',
      user_rating: finalRating,
      is_like: finalLike,
      stats: {
        total_ratings: stats[0].total_ratings,
        avg_rating: parseFloat(parseFloat(stats[0].avg_rating).toFixed(1)),
        likes_count: stats[0].likes_count || 0,
        dislikes_count: stats[0].dislikes_count || 0
      }
    });
  } catch (err) {
    console.error('rateVideo error:', err);
    return res.status(500).json({ success: false, message: 'Failed to record rating.' });
  }
}

// GET /api/videos/:id/ratings - Summary of ratings
async function getRatings(req, res) {
  try {
    const videoId = parseInt(req.params.id, 10);
    const [stats] = await db.query(`
      SELECT 
        COUNT(id) as total_ratings,
        COALESCE(AVG(rating), 0) as avg_rating,
        SUM(CASE WHEN is_like = 1 THEN 1 ELSE 0 END) as likes_count,
        SUM(CASE WHEN is_like = 0 THEN 1 ELSE 0 END) as dislikes_count
      FROM ratings WHERE video_id = ?
    `, [videoId]);

    return res.json({
      success: true,
      stats: {
        total_ratings: stats[0].total_ratings || 0,
        avg_rating: parseFloat(parseFloat(stats[0].avg_rating).toFixed(1)),
        likes_count: stats[0].likes_count || 0,
        dislikes_count: stats[0].dislikes_count || 0
      }
    });
  } catch (err) {
    console.error('getRatings error:', err);
    return res.status(500).json({ success: false, message: 'Failed to retrieve ratings.' });
  }
}

// POST /api/videos/:id/reviews - Submit review
async function addReview(req, res) {
  try {
    const videoId = parseInt(req.params.id, 10);
    const userId = req.user.id;
    const { review_text } = req.body;

    if (!review_text || !review_text.trim()) {
      return res.status(400).json({ success: false, message: 'Review text cannot be empty.' });
    }

    const [result] = await db.query(
      'INSERT INTO reviews (video_id, user_id, review_text, is_approved) VALUES (?, ?, ?, 1)',
      [videoId, userId, review_text.trim()]
    );

    return res.status(201).json({
      success: true,
      message: 'Review posted successfully.',
      review_id: result.insertId
    });
  } catch (err) {
    console.error('addReview error:', err);
    return res.status(500).json({ success: false, message: 'Failed to submit review.' });
  }
}

// GET /api/videos/:id/reviews - List approved reviews
async function getReviews(req, res) {
  try {
    const videoId = parseInt(req.params.id, 10);
    const [rows] = await db.query(`
      SELECT 
        rev.id,
        rev.review_text,
        rev.created_at,
        u.id as user_id,
        u.name as user_name,
        u.avatar as user_avatar,
        r.rating as user_rating
      FROM reviews rev
      JOIN users u ON rev.user_id = u.id
      LEFT JOIN ratings r ON rev.video_id = r.video_id AND rev.user_id = r.user_id
      WHERE rev.video_id = ? AND rev.is_approved = 1
      ORDER BY rev.created_at DESC
    `, [videoId]);

    return res.json({ success: true, data: rows });
  } catch (err) {
    console.error('getReviews error:', err);
    return res.status(500).json({ success: false, message: 'Failed to retrieve reviews.' });
  }
}

module.exports = {
  rateVideo,
  getRatings,
  addReview,
  getReviews
};
