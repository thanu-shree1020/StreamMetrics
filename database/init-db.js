const path = require('path');
const serverNodeModules = path.join(__dirname, '../server/node_modules');
const mysql = require(path.join(serverNodeModules, 'mysql2/promise'));
const bcrypt = require(path.join(serverNodeModules, 'bcryptjs'));
const fs = require('fs');
const dotenv = require(path.join(serverNodeModules, 'dotenv'));

dotenv.config({ path: path.join(__dirname, '../server/.env') });

const DB_CONFIG = {
  host: process.env.DB_HOST || '127.0.0.1',
  port: parseInt(process.env.DB_PORT || '3306', 10),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'Pavan@2007',
  multipleStatements: true
};

// SVG poster generator for seed media
function generatePosterSVG(title, category, color1, color2) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1200" width="800" height="1200">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${color1}" />
      <stop offset="60%" stop-color="#0f0c20" />
      <stop offset="100%" stop-color="${color2}" />
    </linearGradient>
    <linearGradient id="overlay" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="50%" stop-color="transparent" />
      <stop offset="100%" stop-color="#09090b" stop-opacity="0.95" />
    </linearGradient>
  </defs>
  <rect width="800" height="1200" fill="url(#bg)" />
  <circle cx="400" cy="450" r="220" fill="${color1}" opacity="0.15" />
  <circle cx="500" cy="380" r="140" fill="${color2}" opacity="0.25" />
  
  <!-- Cinema Graphic -->
  <g transform="translate(320, 370)">
    <circle cx="80" cy="80" r="70" fill="none" stroke="#a78bfa" stroke-width="4" opacity="0.4"/>
    <polygon points="65,50 115,80 65,110" fill="#a78bfa" opacity="0.7"/>
  </g>

  <rect width="800" height="1200" fill="url(#overlay)" />

  <!-- Badge -->
  <rect x="60" y="860" width="160" height="36" rx="8" fill="#8b5cf6" opacity="0.9"/>
  <text x="140" y="884" font-family="system-ui, sans-serif" font-size="14" font-weight="bold" fill="#ffffff" text-anchor="middle" letter-spacing="1">${category.toUpperCase()}</text>

  <!-- Title & Branding -->
  <text x="60" y="940" font-family="system-ui, sans-serif" font-size="44" font-weight="900" fill="#ffffff">${title.length > 25 ? title.substring(0, 22) + '...' : title}</text>
  <text x="60" y="990" font-family="system-ui, sans-serif" font-size="20" fill="#94a3b8">STREAMMETRICS ORIGINAL 4K HDR</text>
  <text x="60" y="1030" font-family="system-ui, sans-serif" font-size="16" fill="#64748b">Dolby Atmos • 60 FPS • High Bitrate</text>
  <line x1="60" y1="1060" x2="740" y2="1060" stroke="#334155" stroke-width="2" />
  <text x="60" y="1100" font-family="system-ui, sans-serif" font-size="18" font-weight="bold" fill="#8b5cf6">★ 4.8 / 5.0  •  Ultra HD  •  5.1 Surround</text>
</svg>`;
}

function generateThumbSVG(title, category, color1, color2) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" width="1280" height="720">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${color1}" />
      <stop offset="50%" stop-color="#0a0a0f" />
      <stop offset="100%" stop-color="${color2}" />
    </linearGradient>
    <linearGradient id="overlay" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="40%" stop-color="transparent" />
      <stop offset="100%" stop-color="#000000" stop-opacity="0.9" />
    </linearGradient>
  </defs>
  <rect width="1280" height="720" fill="url(#bg)" />
  <circle cx="640" cy="300" r="160" fill="${color1}" opacity="0.2" />
  
  <!-- Play Icon -->
  <circle cx="640" cy="300" r="55" fill="#8b5cf6" opacity="0.8"/>
  <polygon points="630,280 660,300 630,320" fill="#ffffff"/>

  <rect width="1280" height="720" fill="url(#overlay)" />

  <rect x="60" y="520" width="140" height="30" rx="6" fill="#6366f1" />
  <text x="130" y="541" font-family="system-ui, sans-serif" font-size="13" font-weight="bold" fill="#ffffff" text-anchor="middle">${category.toUpperCase()}</text>
  <text x="60" y="600" font-family="system-ui, sans-serif" font-size="42" font-weight="800" fill="#ffffff">${title}</text>
  <text x="60" y="645" font-family="system-ui, sans-serif" font-size="20" fill="#94a3b8">StreamMetrics Exclusive • 1080p Full HD</text>
</svg>`;
}

async function init() {
  console.log('🚀 Initializing StreamMetrics Database & Storage...');
  
  let conn;
  try {
    conn = await mysql.createConnection(DB_CONFIG);
    console.log(' Connected to MySQL Server at', DB_CONFIG.host);
    
    // Create database if not exists
    await conn.query(`CREATE DATABASE IF NOT EXISTS streammetrics CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`);
    await conn.query(`USE streammetrics;`);
    console.log(' Database "streammetrics" ready.');

    // Read and run schema.sql
    const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
    const statements = schemaSql
      .replace(/--.*$/gm, '')
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0);

    for (const stmt of statements) {
      if (!stmt.toUpperCase().startsWith('CREATE DATABASE') && !stmt.toUpperCase().startsWith('USE')) {
        await conn.query(stmt);
      }
    }
    console.log(' All 12 tables created successfully.');

    // Password hashes
    const adminHash = await bcrypt.hash('Admin@1234', 10);
    const viewerHash = await bcrypt.hash('Viewer@1234', 10);

    // Insert Admin and Viewer Users
    await conn.query(`
      INSERT INTO users (id, name, email, password_hash, role, is_active)
      VALUES 
        (1, 'Platform Admin', 'admin@streammetrics.com', ?, 'admin', 1),
        (2, 'Pavan Kumar', 'viewer@streammetrics.com', ?, 'user', 1),
        (3, 'Sarah Connor', 'sarah@streammetrics.com', ?, 'user', 1),
        (4, 'Alex Mercer', 'alex@streammetrics.com', ?, 'user', 1)
      ON DUPLICATE KEY UPDATE 
        name = VALUES(name),
        password_hash = VALUES(password_hash),
        role = VALUES(role),
        is_active = VALUES(is_active);
    `, [adminHash, viewerHash, viewerHash, viewerHash]);
    console.log(' Users seeded (Admin: admin@streammetrics.com / Admin@1234, User: viewer@streammetrics.com / Viewer@1234)');

    // Insert Categories
    const categories = [
      ['Movies', 'movies', 'Feature length cinema across multiple genres'],
      ['Web Series', 'web-series', 'Multi-episode drama, thriller and episodic stories'],
      ['Documentaries', 'documentaries', 'In-depth real world explorations, science and history'],
      ['Technology', 'technology', 'Cutting-edge software, hardware, AI and computing innovations'],
      ['Education', 'education', 'Masterclasses, technical tutorials and academic lectures'],
      ['Sports', 'sports', 'High octane racing, athletics, football and extreme sports'],
      ['Entertainment', 'entertainment', 'Comedy, reality showcases and pop-culture events'],
      ['Short Films', 'short-films', 'Award-winning creative short form cinema and indie projects'],
      ['Music', 'music', 'Concerts, acoustic performances, orchestral and electronic live sets']
    ];

    for (const [name, slug, desc] of categories) {
      await conn.query(`
        INSERT INTO categories (name, slug, description)
        VALUES (?, ?, ?)
        ON DUPLICATE KEY UPDATE description = VALUES(description);
      `, [name, slug, desc]);
    }
    console.log(' Categories seeded.');

    // Prepare Upload Directories
    const uploadsDir = path.join(__dirname, '../server/uploads');
    const dirs = ['videos', 'previews', 'posters', 'thumbnails'];
    dirs.forEach(d => {
      const p = path.join(uploadsDir, d);
      if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true });
    });

    // Sample video file path
    const sampleSrcVideo = path.join(uploadsDir, 'videos/sample_bigbuckbunny.mp4');
    const hasSampleVideo = fs.existsSync(sampleSrcVideo);

    // Seed Videos data
    const seedVideos = [
      {
        id: 1,
        title: 'Cosmic Horizons: Beyond the Known Universe',
        synopsis: 'An awe-inspiring journey through deep space, black holes, and the secrets of quantum cosmology.',
        description: 'From the birth of stars in stellar nurseries to the mysterious gravitational pull of supermassive black holes, Cosmic Horizons takes viewers on an unprecedented high-resolution odyssey into the farthest reaches of observable space. Featuring interviews with leading astrophysicists and stunning visual simulations.',
        category: 'Documentaries',
        genres: ['Science', 'Space', 'Cosmology'],
        language: 'English',
        release_year: 2025,
        duration_seconds: 640,
        age_suitability: 'All Ages',
        tags: 'space,cosmos,astronomy,science,4k',
        is_featured: 1,
        status: 'published',
        color1: '#1e1b4b',
        color2: '#4338ca',
        resolution: '4K UHD',
        bitrate_kbps: 6500
      },
      {
        id: 2,
        title: 'CyberPulse: The Silicon Frontier',
        synopsis: 'Inside the high-stakes race to develop autonomous neural networks and defend critical cyberspace.',
        description: 'CyberPulse examines the clash between artificial intelligence researchers, state-sponsored cyber operatives, and digital privacy defenders. Follow the teams building next-generation cryptographic architectures designed to withstand quantum decryption.',
        category: 'Technology',
        genres: ['Tech', 'AI', 'Cybersecurity'],
        language: 'English',
        release_year: 2025,
        duration_seconds: 450,
        age_suitability: '13+',
        tags: 'tech,ai,cyber,coding,future',
        is_featured: 1,
        status: 'published',
        color1: '#064e3b',
        color2: '#047857',
        resolution: '1080p Full HD',
        bitrate_kbps: 4800
      },
      {
        id: 3,
        title: 'Echoes of the Serengeti',
        synopsis: 'Witness the great annual migration across the vast plains and treacherous river crossings.',
        description: 'Captured over eighteen months with state-of-the-art cinematic drone systems and night vision optics, Echoes of the Serengeti provides an intimate portrait of survival, predator-prey dynamics, and natural harmony in one of Earth’s most vital ecosystems.',
        category: 'Documentaries',
        genres: ['Nature', 'Wildlife', 'Adventure'],
        language: 'English',
        release_year: 2024,
        duration_seconds: 580,
        age_suitability: 'All Ages',
        tags: 'nature,animals,wildlife,safari',
        is_featured: 0,
        status: 'published',
        color1: '#78350f',
        color2: '#b45309',
        resolution: '1080p Full HD',
        bitrate_kbps: 4200
      },
      {
        id: 4,
        title: 'Apex Velocity: Formula Grand Prix',
        synopsis: 'Experience the extreme physics, telemetry analysis, and split-second tactics of high-speed racing.',
        description: 'Go behind the pit lane wall as engineers analyze millions of data points per lap while drivers push aerodynamic limits at over 320 kilometers per hour. A thrilling deep dive into modern motorsport engineering.',
        category: 'Sports',
        genres: ['Racing', 'Motorsport', 'Engineering'],
        language: 'English',
        release_year: 2025,
        duration_seconds: 380,
        age_suitability: '13+',
        tags: 'racing,f1,speed,sports',
        is_featured: 1,
        status: 'published',
        color1: '#881337',
        color2: '#be123c',
        resolution: '1080p Full HD',
        bitrate_kbps: 5200
      },
      {
        id: 5,
        title: 'Quantum Code: Building the Future',
        synopsis: 'A comprehensive visual masterclass on quantum computing, qubits, and quantum algorithm theory.',
        description: 'Demystifying superposition, quantum entanglement, and Shor algorithm principles. Designed for software engineers, students, and curious minds seeking to understand the computing paradigm of tomorrow.',
        category: 'Education',
        genres: ['STEM', 'Quantum', 'Computing'],
        language: 'English',
        release_year: 2024,
        duration_seconds: 510,
        age_suitability: 'All Ages',
        tags: 'education,quantum,programming,physics',
        is_featured: 0,
        status: 'published',
        color1: '#312e81',
        color2: '#4f46e5',
        resolution: '1080p Full HD',
        bitrate_kbps: 4000
      },
      {
        id: 6,
        title: 'Midnight Symphony in Tokyo',
        synopsis: 'An unforgettable orchestral fusion of classical instruments and electronic ambient soundscapes.',
        description: 'Recorded live at the Tokyo Metropolitan Theatre, this landmark performance brings together an 80-piece symphony orchestra and modern modular synthesis artists for a mesmerizing audiovisual journey.',
        category: 'Music',
        genres: ['Concert', 'Orchestral', 'Electronic'],
        language: 'Japanese/English',
        release_year: 2025,
        duration_seconds: 720,
        age_suitability: 'All Ages',
        tags: 'music,concert,orchestra,ambient,live',
        is_featured: 0,
        status: 'published',
        color1: '#581c87',
        color2: '#7e22ce',
        resolution: '4K UHD',
        bitrate_kbps: 6000
      },
      {
        id: 7,
        title: 'The Neon Labyrinth',
        synopsis: 'A neo-noir detective searches for an elusive hacker through the neon-soaked alleys of Neo-Veridia.',
        description: 'Atmospheric cinematography and high-tension pacing define this award-winning indie short film about corporate espionage, lost memories, and artificial identity.',
        category: 'Short Films',
        genres: ['Neo-Noir', 'Thriller', 'Mystery'],
        language: 'English',
        release_year: 2025,
        duration_seconds: 310,
        age_suitability: '16+',
        tags: 'noir,thriller,mystery,shortfilm',
        is_featured: 0,
        status: 'published',
        color1: '#0f172a',
        color2: '#2563eb',
        resolution: '1080p Full HD',
        bitrate_kbps: 4500
      },
      {
        id: 8,
        title: 'Infinite Odyssey: The Jump Protocol',
        synopsis: 'Episode 1: The crew of exploratory vessel Aegis prepares to execute humanity’s first hyperspace jump.',
        description: 'The pilot episode of the acclaimed sci-fi web series. When an unexpected gravitational anomaly threatens the ship during jump calibration, Commander Vane must make an agonizing choice.',
        category: 'Web Series',
        genres: ['Sci-Fi', 'Drama', 'Episodic'],
        language: 'English',
        release_year: 2025,
        duration_seconds: 900,
        age_suitability: '13+',
        tags: 'series,scifi,space,episode1',
        is_featured: 1,
        status: 'published',
        color1: '#172554',
        color2: '#1d4ed8',
        resolution: '4K UHD',
        bitrate_kbps: 5800
      }
    ];

    // Get categories map
    const [catRows] = await conn.query(`SELECT id, name FROM categories`);
    const catMap = {};
    catRows.forEach(r => { catMap[r.name] = r.id; });

    for (const v of seedVideos) {
      const fullVidFileName = `video_${v.id}_full.mp4`;
      const prevVidFileName = `video_${v.id}_preview.mp4`;
      const posterFileName = `poster_${v.id}.svg`;
      const thumbFileName = `thumb_${v.id}.svg`;

      const fullVidPath = path.join(uploadsDir, 'videos', fullVidFileName);
      const prevVidPath = path.join(uploadsDir, 'previews', prevVidFileName);
      const posterPath = path.join(uploadsDir, 'posters', posterFileName);
      const thumbPath = path.join(uploadsDir, 'thumbnails', thumbFileName);

      // Create video copies if sample exists
      if (hasSampleVideo) {
        if (!fs.existsSync(fullVidPath)) fs.copyFileSync(sampleSrcVideo, fullVidPath);
        if (!fs.existsSync(prevVidPath)) fs.copyFileSync(sampleSrcVideo, prevVidPath);
      }

      // Generate SVG artwork
      fs.writeFileSync(posterPath, generatePosterSVG(v.title, v.category, v.color1, v.color2), 'utf8');
      fs.writeFileSync(thumbPath, generateThumbSVG(v.title, v.category, v.color1, v.color2), 'utf8');

      const fullSize = fs.existsSync(fullVidPath) ? fs.statSync(fullVidPath).size : 788493;
      const prevSize = fs.existsSync(prevVidPath) ? fs.statSync(prevVidPath).size : 788493;

      const catId = catMap[v.category] || null;

      await conn.query(`
        INSERT INTO videos (
          id, title, synopsis, description, category_id, genres, language, release_year,
          duration_seconds, age_suitability, tags, is_featured, status,
          full_video_path, preview_video_path, poster_path, thumbnail_path,
          full_video_size, preview_video_size, resolution, bitrate_kbps, created_by
        ) VALUES (
          ?, ?, ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?,
          ?, ?, ?, ?,
          ?, ?, ?, ?, 1
        ) ON DUPLICATE KEY UPDATE
          title = VALUES(title),
          synopsis = VALUES(synopsis),
          description = VALUES(description),
          category_id = VALUES(category_id),
          genres = VALUES(genres),
          duration_seconds = VALUES(duration_seconds),
          is_featured = VALUES(is_featured),
          status = VALUES(status),
          full_video_path = VALUES(full_video_path),
          preview_video_path = VALUES(preview_video_path),
          poster_path = VALUES(poster_path),
          thumbnail_path = VALUES(thumbnail_path),
          full_video_size = VALUES(full_video_size),
          preview_video_size = VALUES(preview_video_size),
          resolution = VALUES(resolution),
          bitrate_kbps = VALUES(bitrate_kbps);
      `, [
        v.id, v.title, v.synopsis, v.description, catId, JSON.stringify(v.genres), v.language, v.release_year,
        v.duration_seconds, v.age_suitability, v.tags, v.is_featured, v.status,
        `/uploads/videos/${fullVidFileName}`, `/uploads/previews/${prevVidFileName}`,
        `/uploads/posters/${posterFileName}`, `/uploads/thumbnails/${thumbFileName}`,
        fullSize, prevSize, v.resolution, v.bitrate_kbps
      ]);

      // Map video_categories
      if (catId) {
        await conn.query(`
          INSERT IGNORE INTO video_categories (video_id, category_id)
          VALUES (?, ?);
        `, [v.id, catId]);
      }
    }
    console.log(' Videos & SVG Media Assets generated successfully.');

    // Seed Ratings & Reviews
    const sampleRatings = [
      [1, 2, 5, 1], // video 1, user 2, 5 stars, like
      [1, 3, 5, 1],
      [1, 4, 4, 1],
      [2, 2, 5, 1],
      [2, 3, 4, 1],
      [3, 2, 4, 1],
      [3, 4, 5, 1],
      [4, 3, 5, 1],
      [4, 2, 4, 1],
      [5, 4, 5, 1],
      [6, 3, 5, 1],
      [7, 2, 4, 1],
      [8, 2, 5, 1]
    ];

    for (const [vid, uid, stars, isLike] of sampleRatings) {
      await conn.query(`
        INSERT INTO ratings (video_id, user_id, rating, is_like)
        VALUES (?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE rating = VALUES(rating), is_like = VALUES(is_like);
      `, [vid, uid, stars, isLike]);
    }

    const sampleReviews = [
      [1, 2, 'Absolute masterpiece! The sound design and high-detail cosmic visuals are breathtaking on an OLED screen.'],
      [1, 3, 'Mind-bending documentary. The explanations of black hole singularity thermodynamics were super clear.'],
      [2, 2, 'Great pacing and fascinating look at real-world cryptographic challenges.'],
      [4, 3, 'Incredible telemetry breakdowns. As an F1 enthusiast, this is peak content.'],
      [6, 3, 'The synthesis of classical violin and modern sub-bass synthesis in Tokyo is hauntingly beautiful.']
    ];

    for (const [vid, uid, text] of sampleReviews) {
      await conn.query(`
        INSERT INTO reviews (video_id, user_id, review_text, is_approved)
        VALUES (?, ?, ?, 1)
        ON DUPLICATE KEY UPDATE review_text = VALUES(review_text);
      `, [vid, uid, text]);
    }
    console.log(' Ratings and Reviews seeded.');

    // Seed Watch Sessions, History, and Stream Events
    const now = new Date();
    for (let dayOffset = 10; dayOffset >= 0; dayOffset--) {
      const sessionDate = new Date(now.getTime() - dayOffset * 24 * 60 * 60 * 1000);
      const vid = (dayOffset % 8) + 1;
      const uid = (dayOffset % 3) + 2;
      const sessId = `sess_hist_${dayOffset}_${Date.now()}`;
      const duration = 200 + Math.floor(Math.random() * 300);
      const transferred = duration * 500 * 1024; // ~500 KB/s
      const isCompleted = duration >= 400 ? 1 : 0;

      await conn.query(`
        INSERT INTO watch_sessions (
          session_id, user_id, video_id, session_start, session_end,
          watch_duration_seconds, max_position_seconds, completion_status,
          selected_quality, transferred_bytes, startup_time_ms, buffering_count,
          buffering_duration_seconds, playback_errors, created_at
        ) VALUES (
          ?, ?, ?, ?, DATE_ADD(?, INTERVAL ? SECOND),
          ?, ?, ?,
          '1080p', ?, 320, 0,
          0.00, 0, ?
        );
      `, [
        sessId, uid, vid, sessionDate, sessionDate, duration,
        duration, duration, isCompleted,
        transferred, sessionDate
      ]);

      // Stream events for drop-off and retention
      await conn.query(`
        INSERT INTO stream_events (session_id, video_id, user_id, event_type, position_seconds, transferred_bytes, created_at)
        VALUES 
          (?, ?, ?, 'start', 0, 1048576, ?),
          (?, ?, ?, 'play', 0, 2097152, ?),
          (?, ?, ?, 'heartbeat', ?, ?, ?);
      `, [
        sessId, vid, uid, sessionDate,
        sessId, vid, uid, sessionDate,
        sessId, vid, uid, Math.floor(duration / 2), transferred, sessionDate
      ]);
    }

    // Seed User Watch History & Watchlist
    await conn.query(`
      INSERT INTO watch_history (user_id, video_id, last_position_seconds, max_position_seconds, completion_percentage, is_completed)
      VALUES 
        (2, 1, 320, 320, 50.00, 0),
        (2, 2, 450, 450, 100.00, 1),
        (2, 4, 180, 180, 47.37, 0)
      ON DUPLICATE KEY UPDATE 
        last_position_seconds = VALUES(last_position_seconds),
        max_position_seconds = VALUES(max_position_seconds),
        completion_percentage = VALUES(completion_percentage),
        is_completed = VALUES(is_completed);
    `);

    await conn.query(`
      INSERT IGNORE INTO watchlist (user_id, video_id)
      VALUES (2, 1), (2, 4), (2, 6);
    `);

    // Seed System Settings
    const settings = [
      ['platform_name', 'StreamMetrics'],
      ['platform_description', 'OTT Platform Content Delivery, Bandwidth & Viewership Analytics System'],
      ['default_resolution', '1080p'],
      ['max_upload_size_mb', '500'],
      ['auto_publish', 'false'],
      ['maintenance_mode', 'false'],
      ['analytics_retention_days', '90']
    ];

    for (const [k, v] of settings) {
      await conn.query(`
        INSERT INTO system_settings (setting_key, setting_value)
        VALUES (?, ?)
        ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value);
      `, [k, v]);
    }

    // Seed Initial Notifications
    await conn.query(`
      INSERT INTO notifications (user_id, title, message, type)
      VALUES 
        (NULL, 'System Update v1.0', 'Welcome to StreamMetrics OTT Platform & Analytics System.', 'system'),
        (2, 'New Release Available', 'Cosmic Horizons 4K HDR is now streaming on StreamMetrics.', 'content');
    `);

    console.log(' System Settings, Notifications & Sample Analytics seeded successfully.');
    console.log('🎉 StreamMetrics Database setup complete!');

  } catch (err) {
    console.error(' Database Initialization Error:', err);
    process.exit(1);
  } finally {
    if (conn) await conn.end();
  }
}

init();
