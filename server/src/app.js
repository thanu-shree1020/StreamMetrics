const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const uploadsBase = (process.env.VERCEL || process.env.NETLIFY)
  ? path.join('/tmp', 'streammetrics-uploads')
  : path.join(__dirname, '../uploads');

const authRoutes = require('./routes/authRoutes');
const videoRoutes = require('./routes/videoRoutes');
const userRoutes = require('./routes/userRoutes');
const sessionRoutes = require('./routes/sessionRoutes');
const adminRoutes = require('./routes/adminRoutes');
const db = require('./config/db');

const app = express();

// Security HTTP headers (cross-origin resource policy set to cross-origin so frontend can load video/image assets)
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }
}));

// CORS configuration. CLIENT_URL may contain a comma-separated list of
// deployed frontend origins (for example production and preview domains).
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map(origin => origin.trim())
  .filter(Boolean);

const corsOptions = {
  origin(origin, callback) {
    // Allow server-to-server and same-origin requests without an Origin header.
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error('Origin is not allowed by CORS'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Range']
};

app.use((req, res, next) => {
  const forwardedProtocol = req.get('x-forwarded-proto');
  const protocol = (forwardedProtocol || req.protocol).split(',')[0].trim();
  const requestOrigin = `${protocol}://${req.get('host')}`;

  // Same-origin Netlify requests do not need to be listed in CLIENT_URL.
  if (req.get('Origin') === requestOrigin) return next();
  return cors(corsOptions)(req, res, next);
});

// Express body parsers
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// General Rate Limiting
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1500, // Limit each IP to 1500 requests per window
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests, please try again later.' }
});
app.use('/api/', apiLimiter);

// Serve static upload assets (posters, thumbnails)
app.use('/uploads', express.static(uploadsBase));

// Mount API routes
app.use('/api/auth', authRoutes);
app.use('/api/videos', videoRoutes);
app.use('/api/user', userRoutes);
app.use('/api/sessions', sessionRoutes);
app.use('/api/admin', adminRoutes);

// Public categories list route
app.get('/api/categories', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT c.*, COUNT(v.id) as video_count
      FROM categories c
      LEFT JOIN videos v ON c.id = v.category_id AND v.status = 'published'
      GROUP BY c.id
      ORDER BY c.name ASC
    `);
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to retrieve categories.' });
  }
});

// Root API Health Check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'StreamMetrics API Server',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  });
});

// 404 Route Handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });
});

// Centralized Error Handler
app.use((err, req, res, next) => {
  console.error('Unhandled Server Error:', err);
  const status = err.status || 500;
  res.status(status).json({
    success: false,
    message: err.message || 'Internal server error occurred.',
    error: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
});

module.exports = app;
