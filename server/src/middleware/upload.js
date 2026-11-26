const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Vercel's deployed filesystem is read-only except for /tmp. This keeps the
// function from failing during module load; files written here are temporary
// and must not be treated as durable media storage.
const uploadsBase = process.env.VERCEL
  ? path.join('/tmp', 'streammetrics-uploads')
  : path.join(__dirname, '../../uploads');

// Ensure directories exist
const uploadDirs = {
  full_video: path.join(uploadsBase, 'videos'),
  preview_video: path.join(uploadsBase, 'previews'),
  poster: path.join(uploadsBase, 'posters'),
  thumbnail: path.join(uploadsBase, 'thumbnails')
};

Object.values(uploadDirs).forEach(dir => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    let dest = uploadDirs.full_video;
    if (file.fieldname === 'preview_video') dest = uploadDirs.preview_video;
    else if (file.fieldname === 'poster') dest = uploadDirs.poster;
    else if (file.fieldname === 'thumbnail') dest = uploadDirs.thumbnail;
    cb(null, dest);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
  }
});

function fileFilter(req, file, cb) {
  const allowedVideoExts = ['.mp4', '.webm', '.mkv', '.mov', '.ogg'];
  const allowedImageExts = ['.jpg', '.jpeg', '.png', '.webp', '.svg'];

  const ext = path.extname(file.originalname).toLowerCase();

  if (file.fieldname === 'full_video' || file.fieldname === 'preview_video') {
    if (allowedVideoExts.includes(ext)) {
      return cb(null, true);
    }
    return cb(new Error(`Invalid video format (${ext}). Allowed: MP4, WebM, MKV, MOV.`));
  } else if (file.fieldname === 'poster' || file.fieldname === 'thumbnail') {
    if (allowedImageExts.includes(ext)) {
      return cb(null, true);
    }
    return cb(new Error(`Invalid image format (${ext}). Allowed: JPG, PNG, WebP, SVG.`));
  }
  cb(null, true);
}

const maxFileSize = parseInt(process.env.MAX_FILE_SIZE_MB || '500', 10) * 1024 * 1024;

const upload = multer({
  storage,
  limits: { fileSize: maxFileSize },
  fileFilter
});

const videoUploadFields = upload.fields([
  { name: 'full_video', maxCount: 1 },
  { name: 'preview_video', maxCount: 1 },
  { name: 'poster', maxCount: 1 },
  { name: 'thumbnail', maxCount: 1 }
]);

module.exports = {
  upload,
  videoUploadFields
};
