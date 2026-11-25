# StreamMetrics – Complete Full-Stack OTT Platform
## Content Delivery, Bandwidth and Viewership Analytics System

**StreamMetrics** is a production-grade full-stack OTT streaming web application and analytics platform. Built with **React, Node.js, Express, and MySQL**, the application features actual video uploading via Multer, separate preview and full-feature video files, HTTP Range request streaming (206 Partial Content), an interactive pre-watch **Video Content Analysis** dashboard, viewer engagement tools (ratings, reviews, watchlist, watch history, resume playback, side-by-side comparison, data consumption estimator), and an enterprise-grade **Admin Studio** with live database-driven KPI cards, telemetry graphs, QoS monitoring, and CSV report exports.

---

## 1. System Architecture & Tech Stack

### Frontend
- **Framework:** React 18 with Vite
- **Language:** JavaScript (ESNext)
- **Styling:** Tailwind CSS (Modern dark cinematic theme with purple and charcoal gradient accents)
- **Routing:** React Router DOM v6
- **HTTP Client:** Axios with JWT request/response interceptors
- **Analytics & Charts:** Recharts (Area, Bar, and Line charts)
- **Icons:** Lucide React

### Backend
- **Runtime:** Node.js
- **Server Framework:** Express.js
- **Database Driver:** `mysql2/promise` (Connection pool with prepared statements)
- **Authentication:** JSON Web Tokens (JWT) & `bcryptjs` password hashing
- **File Uploading:** Multer with file type validation and size restrictions (up to 500 MB)
- **Security:** Helmet, CORS, and Express Rate Limiting
- **Video Delivery Engine:** Native HTTP Range request streaming with 206 Partial Content responses and byte transfer tracking

### Database
- **Engine:** MySQL 8.0 (`streammetrics` database)
- **Tables (12 normalized tables):** `users`, `categories`, `videos`, `video_categories`, `ratings`, `reviews`, `watch_history`, `watch_sessions`, `watchlist`, `stream_events`, `notifications`, `system_settings`

---

## 2. Project Folder Structure

```
StreamMetrics/
├── client/                      # React + Vite Frontend
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/         # Navbar, Footer, VideoCard, Modal
│   │   │   └── player/         # VideoPlayer with HTTP Range & Telemetry
│   │   ├── context/            # AuthContext (JWT, user state, login/logout)
│   │   ├── layouts/            # ViewerLayout & AdminLayout
│   │   ├── pages/
│   │   │   ├── viewer/         # Home, Explore, Categories, VideoDetails, Watch, Watchlist, History, Compare, Auth
│   │   │   └── admin/          # Overview, Content, Upload, Categories, Users, Reviews, Analytics, Reports, Settings, Profile
│   │   ├── services/           # Axios API service
│   │   ├── App.jsx             # React Routes
│   │   ├── main.jsx            # Entry point
│   │   └── index.css           # Tailwind directives & OTT Dark Theme
│   ├── package.json
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   └── vite.config.js          # API proxy to backend
│
├── server/                      # Node.js + Express Backend
│   ├── src/
│   │   ├── config/             # MySQL connection pool (db.js)
│   │   ├── controllers/        # auth, video, user, session, admin, rating
│   │   ├── middleware/         # JWT auth, Multer upload, error handler
│   │   ├── routes/             # auth, video, user, session, admin
│   │   ├── app.js              # Express app configuration & middlewares
│   │   └── server.js           # Server bootstrap
│   ├── uploads/                # Local file storage for uploaded media
│   │   ├── videos/             # Full video files (.mp4)
│   │   ├── previews/           # Trailer preview files (.mp4)
│   │   ├── posters/            # Vertical posters (.svg / .jpg)
│   │   └── thumbnails/         # 16:9 banners (.svg / .jpg)
│   ├── package.json
│   └── .env                    # Environment variables
│
├── database/
│   ├── schema.sql              # Normalized database DDL (12 tables)
│   ├── seed.sql                # SQL seed reference
│   └── init-db.js              # Automated database & seed media initialization script
│
├── .env.example                # Sample environment documentation
├── .gitignore                  # Git ignore rules
└── README.md                   # Complete system documentation
```

---

## 3. Prerequisites

- **Node.js:** v18.0.0 or higher (v24+ recommended)
- **npm:** v9.0.0 or higher
- **MySQL Server:** 8.0 running on `localhost:3306`

---

## 4. Setup & Database Initialization

### 1. Configure Backend Environment
Copy `.env.example` to `server/.env` (or verify `server/.env` exists):
```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173

DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=streammetrics

JWT_SECRET=streammetrics_jwt_super_secure_key_2026_ott_analytics
JWT_EXPIRES_IN=7d
MAX_FILE_SIZE_MB=500
```

### 2. Initialize Database & Seed Content
Run the automated initialization script from the project root:
```bash
node database/init-db.js
```
This script automatically:
1. Connects to your local MySQL instance.
2. Creates the `streammetrics` database if it does not exist.
3. Executes `database/schema.sql` to build all 12 tables with constraints, indexes, and foreign keys.
4. Seeds categories (Movies, Web Series, Documentaries, Technology, Sports, Education, Entertainment, Short Films, Music).
5. Creates the default Administrator and Demo Viewer accounts with bcrypt-hashed passwords.
6. Populates 8 sample titles, generates video files in `server/uploads/videos/` and `server/uploads/previews/`, and creates SVG posters in `server/uploads/posters/` and `server/uploads/thumbnails/`.
7. Seeds real watch sessions, ratings, reviews, and stream events so dashboard KPI cards and analytics charts show live data immediately.

---

## 5. Running the Application

Open two terminal windows:

### Terminal 1 – Start the Backend Server (Port 5000)
```bash
cd server
npm start
```
The server will start at: `http://localhost:5000`

### Terminal 2 – Start the Frontend Client (Port 5173)
```bash
cd client
npm run dev
```
The client will start at: `http://localhost:5173`

Open `http://localhost:5173` in your browser.

---

## 6. Preloaded Accounts & Credentials

| Role | Email | Password | Permissions |
|---|---|---|---|
| **Platform Administrator** | `admin@streammetrics.com` | `Admin@1234` | Full access to Admin Studio, video uploads, user management, telemetry analytics, and CSV exports |
| **Demo Viewer** | `viewer@streammetrics.com` | `Viewer@1234` | Full viewer access to streaming, ratings, reviews, watchlist, and history |

*(Both accounts are preloaded with one-click autofill buttons on the `/login` screen).*

---

## 7. Key Features Walkthrough

### A. Viewer Website
1. **Home Page (`/`):**
   - Featured video billboard banner with Play Now, Preview Trailer, and Content Analysis buttons.
   - Continue Watching row for authenticated users displaying exact playback percentages.
   - Trending Now, Top-Rated, and Recently Added video carousels.
   - Dynamic Category navigation pills.
2. **Explore Page (`/explore`):**
   - Full catalog filtering by Category, Language, Release Year, and Minimum Rating.
   - Sorting options: Trending Status, Recently Uploaded, Highest Rated, and Most Views.
   - Live search input matching titles, synopses, and tags.
3. **Categories Page (`/categories`):**
   - Curated category channels with icons, descriptions, and dynamic title grids.
4. **Video Content Analysis Page (`/video/:id`) – Core Highlight:**
   - Pre-watch decision engine allowing viewers to evaluate content before streaming:
     - High-res poster, synopsis, full description, genres, language, year, age suitability.
     - **Database-Derived Pre-Watch Metrics:** Average rating, total ratings count, 1-to-5 star rating distribution bars with counts and percentages, total views, unique viewers, completion rate (% of viewers finishing &gt;90%), total watch hours, popularity score, and trending rank.
     - **Audience Retention Curve:** Interactive Recharts area chart showing drop-off rate across normalized 10% interval buckets.
     - **Data Consumption Estimator:** Bitrate calculation matrix for 360p, 480p, 720p, 1080p, and 4K based on exact video duration.
     - **Action Controls:** Embedded Preview Trailer, Watch Full Video, Watchlist toggle, 5-star rating selector, and Like/Dislike buttons.
     - **Community Reviews:** Verified user reviews with star badges and review submission form.
     - **Recommended Content:** Algorithmic similar titles based on category and genre overlap.
5. **Video Streaming Player (`/watch/:id`):**
   - HTML5 video player backed by Express HTTP Range streaming (`206 Partial Content`).
   - Range header parsing (`bytes=start-end`) with progressive chunk streaming.
   - Controls: Play/pause, 10s forward/rewind, volume slider, mute, 6 playback speeds (0.5x to 2x), resolution selector (360p to 4K), and fullscreen mode.
   - **Resume Playback:** Detects previous watch positions and prompts the viewer to continue or start over.
   - **Real-Time Telemetry:** Connects each session to backend tracking; logs startup latency, periodic progress heartbeats, buffering events, and transferred bytes.
6. **Watchlist & History (`/watchlist`, `/history`):**
   - Save titles for later; view playback completion bars and resume watching with one click.
7. **Video Comparison Tool (`/compare`):**
   - Select two videos from dropdowns to compare Ratings, Views, Likes, Completion Rates, and Popularity Scores with visual comparative split bars.

### B. Admin Studio (`/admin/dashboard`)
1. **Overview Dashboard:** Live database KPI cards (Total Videos, Published, Draft, Users, Views, Unique Viewers, Watch Hours, Bandwidth in MB/GB, QoS Success Rate, Platform Avg Rating) with date filter tabs (Today, 7D, 30D, 90D) and interactive Recharts charts.
2. **Content Management (`/admin/content`):** Tabular management of all videos with status badges (published, draft, unpublished), views, ratings, bandwidth usage, quick publish/unpublish toggles, edit modal, test stream link, and permanent deletion.
3. **Video Upload Studio (`/admin/upload`):** Upload full video files, separate preview trailers, poster images, and horizontal thumbnails via Multer with live percentage upload progress bar.
4. **Categories Management (`/admin/categories`):** Add, update, and remove categories and slugs.
5. **User Management (`/admin/users`):** View registered accounts, viewing stats, activate/deactivate accounts, and adjust roles with unauthorized self-demotion prevention.
6. **Review Moderation (`/admin/reviews`):** Audit community comments, approve or hide inappropriate reviews, and delete submissions.
7. **Viewership Analytics (`/admin/analytics/viewership`):** Deep retention analytics, drop-off curves across 10% interval buckets, and ranked videos by documented trending score formula.
8. **Bandwidth Analytics (`/admin/analytics/bandwidth`):** Bandwidth monitoring separating actual measured bytes transferred from streaming responses vs theoretical bitrate estimates, daily consumption trend charts, and bandwidth by quality profile.
9. **Streaming Performance (`/admin/analytics/performance`):** QoS monitoring including playback success rate, average startup latency, total re-buffering events, and decoder error distribution.
10. **Reports & CSV Export (`/admin/reports`):** Generate Viewership, Bandwidth, and Performance audits with one-click CSV file downloads.
11. **Notifications (`/admin/notifications`):** Broadcast system announcements and alerts.
12. **Settings (`/admin/settings`):** Configure platform name, description, default resolution, upload size limits, and maintenance mode.

---

## 8. HTTP REST API Reference

### Authentication
- `POST /api/auth/register` – Register a new viewer account
- `POST /api/auth/login` – Login for viewer and admin
- `POST /api/auth/logout` – Clear session
- `GET /api/auth/me` – Current user profile and counts (Protected)

### Videos & Streaming
- `GET /api/videos` – List published videos with filters and pagination
- `GET /api/videos/search?q=:query` – Search titles, synopses, and tags
- `GET /api/videos/:id` – Content analysis details, pre-watch metrics, ratings distribution, and reviews
- `GET /api/videos/:id/stream` – HTTP Range streaming for full video (Supports `Range: bytes=start-end`)
- `GET /api/videos/:id/preview` – HTTP Range streaming for preview trailer video
- `GET /api/videos/:id/analytics` – Retention drop-off curve for video

### Ratings & Reviews
- `POST /api/videos/:id/rating` – Rate video (1 to 5 stars) and like/dislike (Protected)
- `GET /api/videos/:id/ratings` – Get ratings summary
- `POST /api/videos/:id/reviews` – Submit viewer text review (Protected)
- `GET /api/videos/:id/reviews` – List approved reviews

### User Studio
- `GET /api/user/watchlist` – Get user's saved watchlist (Protected)
- `POST /api/user/watchlist/:videoId` – Add video to watchlist (Protected)
- `DELETE /api/user/watchlist/:videoId` – Remove video from watchlist (Protected)
- `GET /api/user/watch-history` – List user watch history with progress (Protected)
- `PUT /api/user/progress/:videoId` – Update playback position and completion status (Protected)

### Telemetry & Sessions
- `POST /api/sessions/start` – Initiate playback tracking session
- `POST /api/sessions/:id/events` – Log telemetry stream event (`play`, `pause`, `seek`, `buffering_start`, `buffering_end`, `error`, `ended`)
- `POST /api/sessions/:id/progress` – Periodic heartbeat progress update
- `POST /api/sessions/:id/end` – Terminate session and calculate completion status

### Admin Studio (Protected by Admin Role)
- `GET /api/admin/dashboard` – Live database KPI cards and charts
- `GET /api/admin/videos` – Full content list with management filters
- `POST /api/admin/videos` – Multipart upload for full video, trailer, poster, and thumbnail
- `PUT /api/admin/videos/:id` – Update video metadata
- `DELETE /api/admin/videos/:id` – Permanently delete video and disk files
- `PUT /api/admin/videos/:id/publish` – Publish video
- `PUT /api/admin/videos/:id/unpublish` – Unpublish video
- `GET /api/admin/users` – User management and activity stats
- `PUT /api/admin/users/:id/status` – Activate/deactivate user and change role
- `GET /api/admin/analytics/viewership` – Audience retention curves and trending scores
- `GET /api/admin/analytics/bandwidth` – Measured vs estimated bandwidth monitoring
- `GET /api/admin/analytics/performance` – Streaming QoS, startup latency, and errors
- `GET /api/admin/reports` – Generate report data or download CSV export (`format=csv`)
- `GET /api/admin/categories` – List categories
- `POST /api/admin/categories` – Create category
- `PUT /api/admin/categories/:id` – Update category
- `DELETE /api/admin/categories/:id` – Delete category
- `GET /api/admin/reviews` – Review moderation list
- `PUT /api/admin/reviews/:id/status` – Approve or hide review
- `DELETE /api/admin/reviews/:id` – Delete review
- `GET /api/admin/settings` – Get platform settings
- `PUT /api/admin/settings` – Update platform settings
- `GET /api/admin/notifications` – List broadcast notifications
- `POST /api/admin/notifications` – Broadcast new notification

---

## 9. Verification & Testing

To test the complete stack programmatically:
```bash
# Verify backend health
curl http://localhost:5000/api/health

# Verify HTTP Range streaming (returns 206 Partial Content)
curl -i -H "Range: bytes=0-1024" http://localhost:5000/api/videos/1/stream

# Verify frontend build
cd client
npm run build
```

---

## 10. License & Academic Submission Note

This project is engineered as a full-stack production-structured college capstone implementation for **StreamMetrics – OTT Platform Content Delivery, Bandwidth & Viewership Analytics System**. All components, database schemas, streaming protocols, and UI dashboards are fully functional and connect to real local backend and MySQL infrastructure.
