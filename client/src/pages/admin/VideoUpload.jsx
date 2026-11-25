import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  UploadCloud, 
  Film, 
  Sparkles, 
  Image, 
  CheckCircle, 
  AlertCircle, 
  FileVideo, 
  Layers, 
  Tag, 
  Clock, 
  ShieldAlert,
  Calendar
} from 'lucide-react';
import api from '../../services/api';

const AVAILABLE_GENRES = [
  'Action', 'Sci-Fi', 'Documentary', 'Technology', 'Drama', 
  'Comedy', 'Thriller', 'Animation', 'Horror', 'Romance', 
  'Crime', 'Adventure', 'Mystery', 'Family', 'Music', 'Sports'
];

export default function VideoUpload() {
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [formData, setFormData] = useState({
    title: '',
    synopsis: '',
    description: '',
    category_id: '',
    genres: [],
    language: 'English',
    release_year: 2025,
    duration_seconds: 600,
    age_suitability: '13+',
    tags: '',
    is_featured: false,
    status: 'published',
    resolution: '1080p',
    bitrate_kbps: 4800
  });

  // Selected file objects
  const [fullVideoFile, setFullVideoFile] = useState(null);
  const [previewVideoFile, setPreviewVideoFile] = useState(null);
  const [posterFile, setPosterFile] = useState(null);
  const [thumbnailFile, setThumbnailFile] = useState(null);

  // Upload status & progress
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    api.get('/categories').then(res => {
      if (res.data.success) {
        setCategories(res.data.data);
        if (res.data.data.length > 0) {
          setFormData(prev => ({ ...prev, category_id: res.data.data[0].id }));
        }
      }
    }).catch(() => {});
  }, []);

  const handleGenreToggle = (genre) => {
    setFormData(prev => {
      const exists = prev.genres.includes(genre);
      return {
        ...prev,
        genres: exists ? prev.genres.filter(g => g !== genre) : [...prev.genres, genre]
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title) {
      setError('Please provide a video title.');
      return;
    }
    if (!fullVideoFile) {
      setError('Please select a full video file (MP4/WebM).');
      return;
    }

    setUploading(true);
    setUploadProgress(0);
    setError(null);
    setSuccess(false);

    try {
      const data = new FormData();
      data.append('title', formData.title);
      data.append('synopsis', formData.synopsis);
      data.append('description', formData.description);
      data.append('category_id', formData.category_id);
      data.append('genres', JSON.stringify(formData.genres));
      data.append('language', formData.language);
      data.append('release_year', formData.release_year);
      data.append('duration_seconds', formData.duration_seconds);
      data.append('age_suitability', formData.age_suitability);
      data.append('tags', formData.tags);
      data.append('is_featured', formData.is_featured ? '1' : '0');
      data.append('status', formData.status);
      data.append('resolution', formData.resolution);
      data.append('bitrate_kbps', formData.bitrate_kbps);

      if (fullVideoFile) data.append('full_video', fullVideoFile);
      if (previewVideoFile) data.append('preview_video', previewVideoFile);
      if (posterFile) data.append('poster', posterFile);
      if (thumbnailFile) data.append('thumbnail', thumbnailFile);

      const res = await api.post('/admin/videos', data, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            setUploadProgress(percent);
          }
        }
      });

      if (res.data.success) {
        setSuccess(true);
        setTimeout(() => {
          navigate('/admin/content');
        }, 1500);
      } else {
        setError(res.data.message || 'Upload failed.');
      }
    } catch (err) {
      console.error('Video upload error:', err);
      setError(err.response?.data?.message || 'Upload failed. Check file size limits.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-16">
      
      {/* Header */}
      <div className="border-b border-surface-border pb-6">
        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
          Upload Content & Video Assets
        </h1>
        <p className="text-xs sm:text-sm text-gray-400 mt-1">
          Upload full feature videos, preview trailers, high-res posters, and configure metadata for streaming.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-300 text-xs flex items-center space-x-2">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-4 rounded-xl bg-emerald-950/60 border border-emerald-800 text-emerald-300 text-xs flex items-center space-x-2">
          <CheckCircle className="w-5 h-5 flex-shrink-0" />
          <span>Video uploaded and ingested successfully! Redirecting to Content Management...</span>
        </div>
      )}

      {/* Upload Progress Bar */}
      {uploading && (
        <div className="p-6 bg-surface rounded-2xl border border-purple-500/40 space-y-3">
          <div className="flex items-center justify-between text-xs font-semibold text-white">
            <span className="flex items-center space-x-2">
              <UploadCloud className="w-4 h-4 text-purple-400 animate-bounce" />
              <span>Uploading Media Packages to Server...</span>
            </span>
            <span className="text-purple-400 font-mono font-bold">{uploadProgress}%</span>
          </div>
          <div className="w-full h-2.5 bg-zinc-800 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-purple-600 to-indigo-500 transition-all duration-300 rounded-full"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
          <p className="text-[11px] text-gray-400">
            Please keep this tab open while files are transferred to server storage.
          </p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8">
        
        {/* Section 1: Video Files (Full & Preview) */}
        <div className="p-6 bg-surface rounded-2xl border border-surface-border space-y-6">
          <div className="flex items-center space-x-2 border-b border-surface-border pb-3">
            <FileVideo className="w-5 h-5 text-purple-400" />
            <h2 className="text-base font-bold text-white">1. Video Source Files</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Full Video File */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-white">
                Full Video Stream File <span className="text-rose-500">*</span>
              </label>
              <div className="border-2 border-dashed border-surface-border hover:border-purple-500/50 rounded-2xl p-6 text-center cursor-pointer transition-colors bg-surface-elevated/40">
                <input
                  type="file"
                  id="full_video"
                  accept="video/mp4,video/webm,video/mkv,video/mov"
                  onChange={(e) => setFullVideoFile(e.target.files[0])}
                  className="hidden"
                />
                <label htmlFor="full_video" className="cursor-pointer space-y-2 block">
                  <FileVideo className="w-8 h-8 text-purple-400 mx-auto" />
                  <div className="text-xs font-semibold text-white">
                    {fullVideoFile ? fullVideoFile.name : 'Select Full Video (MP4, WebM)'}
                  </div>
                  <span className="text-[10px] text-gray-500 block">
                    {fullVideoFile ? `${Math.round(fullVideoFile.size / (1024 * 1024))} MB` : 'Max 500 MB per file'}
                  </span>
                </label>
              </div>
            </div>

            {/* Preview / Trailer Video File */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-white">
                Preview / Trailer Video File <span className="text-gray-400 font-normal">(Recommended 30-90s)</span>
              </label>
              <div className="border-2 border-dashed border-surface-border hover:border-purple-500/50 rounded-2xl p-6 text-center cursor-pointer transition-colors bg-surface-elevated/40">
                <input
                  type="file"
                  id="preview_video"
                  accept="video/mp4,video/webm,video/mkv,video/mov"
                  onChange={(e) => setPreviewVideoFile(e.target.files[0])}
                  className="hidden"
                />
                <label htmlFor="preview_video" className="cursor-pointer space-y-2 block">
                  <Sparkles className="w-8 h-8 text-indigo-400 mx-auto" />
                  <div className="text-xs font-semibold text-white">
                    {previewVideoFile ? previewVideoFile.name : 'Select Trailer / Preview File'}
                  </div>
                  <span className="text-[10px] text-gray-500 block">
                    {previewVideoFile ? `${Math.round(previewVideoFile.size / (1024 * 1024))} MB` : 'Pre-watch trailer clip'}
                  </span>
                </label>
              </div>
            </div>

          </div>
        </div>

        {/* Section 2: Visual Artwork (Poster & Thumbnail) */}
        <div className="p-6 bg-surface rounded-2xl border border-surface-border space-y-6">
          <div className="flex items-center space-x-2 border-b border-surface-border pb-3">
            <Image className="w-5 h-5 text-indigo-400" />
            <h2 className="text-base font-bold text-white">2. Visual Artwork & Posters</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Poster Artwork (2:3 Aspect Ratio) */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-white">
                Vertical Poster Artwork <span className="text-gray-400 font-normal">(2:3 Aspect Ratio, JPG/PNG/SVG)</span>
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setPosterFile(e.target.files[0])}
                className="w-full text-xs text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-purple-600 file:text-white hover:file:bg-purple-500 cursor-pointer"
              />
              {posterFile && (
                <span className="text-[11px] text-purple-300 font-mono block">Selected: {posterFile.name}</span>
              )}
            </div>

            {/* Thumbnail Artwork (16:9 Aspect Ratio) */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-white">
                Horizontal Banner / Thumbnail <span className="text-gray-400 font-normal">(16:9 Aspect Ratio, JPG/PNG/SVG)</span>
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setThumbnailFile(e.target.files[0])}
                className="w-full text-xs text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-purple-600 file:text-white hover:file:bg-purple-500 cursor-pointer"
              />
              {thumbnailFile && (
                <span className="text-[11px] text-purple-300 font-mono block">Selected: {thumbnailFile.name}</span>
              )}
            </div>

          </div>
        </div>

        {/* Section 3: Metadata & Categorization */}
        <div className="p-6 bg-surface rounded-2xl border border-surface-border space-y-6">
          <div className="flex items-center space-x-2 border-b border-surface-border pb-3">
            <Layers className="w-5 h-5 text-cyan-400" />
            <h2 className="text-base font-bold text-white">3. Content Metadata & Details</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            
            {/* Title */}
            <div className="md:col-span-2 space-y-1">
              <label className="block text-xs font-bold text-gray-300">Video Title <span className="text-rose-500">*</span></label>
              <input
                type="text"
                required
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="e.g. Cosmic Horizons: Deep Space 4K"
                className="w-full bg-surface-elevated text-xs text-white p-3 rounded-xl border border-surface-border focus:outline-none focus:border-purple-500"
              />
            </div>

            {/* Category */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-gray-300">Category</label>
              <select
                value={formData.category_id}
                onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                className="w-full bg-surface-elevated text-xs text-white p-3 rounded-xl border border-surface-border focus:outline-none focus:border-purple-500"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            {/* Short Synopsis */}
            <div className="md:col-span-3 space-y-1">
              <label className="block text-xs font-bold text-gray-300">Short Synopsis <span className="text-gray-500 font-normal">(Shown in cards and hero)</span></label>
              <input
                type="text"
                value={formData.synopsis}
                onChange={(e) => setFormData({ ...formData, synopsis: e.target.value })}
                placeholder="A compelling 1-2 sentence hook explaining the video."
                className="w-full bg-surface-elevated text-xs text-white p-3 rounded-xl border border-surface-border focus:outline-none focus:border-purple-500"
              />
            </div>

            {/* Full Description */}
            <div className="md:col-span-3 space-y-1">
              <label className="block text-xs font-bold text-gray-300">Full Description</label>
              <textarea
                rows={3}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Comprehensive background, director notes, episode overview..."
                className="w-full bg-surface-elevated text-xs text-white p-3 rounded-xl border border-surface-border focus:outline-none focus:border-purple-500"
              />
            </div>

            {/* Language */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-gray-300">Audio Language</label>
              <input
                type="text"
                value={formData.language}
                onChange={(e) => setFormData({ ...formData, language: e.target.value })}
                className="w-full bg-surface-elevated text-xs text-white p-3 rounded-xl border border-surface-border"
              />
            </div>

            {/* Release Year */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-gray-300">Release Year</label>
              <input
                type="number"
                value={formData.release_year}
                onChange={(e) => setFormData({ ...formData, release_year: parseInt(e.target.value, 10) })}
                className="w-full bg-surface-elevated text-xs text-white p-3 rounded-xl border border-surface-border"
              />
            </div>

            {/* Duration (Seconds) */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-gray-300">Duration in Seconds</label>
              <input
                type="number"
                value={formData.duration_seconds}
                onChange={(e) => setFormData({ ...formData, duration_seconds: parseInt(e.target.value, 10) })}
                className="w-full bg-surface-elevated text-xs text-white p-3 rounded-xl border border-surface-border"
              />
            </div>

            {/* Age Suitability */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-gray-300">Age Rating</label>
              <select
                value={formData.age_suitability}
                onChange={(e) => setFormData({ ...formData, age_suitability: e.target.value })}
                className="w-full bg-surface-elevated text-xs text-white p-3 rounded-xl border border-surface-border"
              >
                <option value="All Ages">All Ages</option>
                <option value="13+">13+</option>
                <option value="16+">16+</option>
                <option value="18+">18+ (Mature)</option>
              </select>
            </div>

            {/* Resolution */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-gray-300">Resolution</label>
              <select
                value={formData.resolution}
                onChange={(e) => setFormData({ ...formData, resolution: e.target.value })}
                className="w-full bg-surface-elevated text-xs text-white p-3 rounded-xl border border-surface-border"
              >
                <option value="4K UHD">4K UHD</option>
                <option value="1080p Full HD">1080p Full HD</option>
                <option value="720p HD">720p HD</option>
              </select>
            </div>

            {/* Bitrate */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-gray-300">Bitrate (kbps)</label>
              <input
                type="number"
                value={formData.bitrate_kbps}
                onChange={(e) => setFormData({ ...formData, bitrate_kbps: parseInt(e.target.value, 10) })}
                className="w-full bg-surface-elevated text-xs text-white p-3 rounded-xl border border-surface-border"
              />
            </div>

            {/* Tags */}
            <div className="md:col-span-3 space-y-1">
              <label className="block text-xs font-bold text-gray-300">Search Tags <span className="text-gray-500 font-normal">(Comma separated)</span></label>
              <input
                type="text"
                value={formData.tags}
                onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                placeholder="space, 4k, documentary, astrophysics"
                className="w-full bg-surface-elevated text-xs text-white p-3 rounded-xl border border-surface-border"
              />
            </div>

            {/* Genres Selection Checkboxes */}
            <div className="md:col-span-3 space-y-2 pt-2">
              <label className="block text-xs font-bold text-gray-300">Select Multiple Genres</label>
              <div className="flex flex-wrap gap-2">
                {AVAILABLE_GENRES.map((g) => {
                  const isChecked = formData.genres.includes(g);
                  return (
                    <button
                      type="button"
                      key={g}
                      onClick={() => handleGenreToggle(g)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                        isChecked
                          ? 'bg-purple-600 border-purple-500 text-white shadow'
                          : 'bg-surface-elevated border-surface-border text-gray-400 hover:text-white'
                      }`}
                    >
                      {g}
                    </button>
                  );
                })}
              </div>
            </div>

          </div>
        </div>

        {/* Section 4: Publishing Status & Featured Toggle */}
        <div className="p-6 bg-surface rounded-2xl border border-surface-border flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-6">
            <div>
              <label className="block text-xs font-bold text-gray-300 mb-1">Publishing State</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="bg-surface-elevated text-xs text-white py-2 px-3 rounded-xl border border-surface-border focus:outline-none focus:border-purple-500"
              >
                <option value="published">Publish Immediately</option>
                <option value="draft">Save as Draft</option>
                <option value="unpublished">Unpublished</option>
              </select>
            </div>

            <div className="flex items-center space-x-2 pt-4 sm:pt-0">
              <input
                type="checkbox"
                id="is_featured"
                checked={formData.is_featured}
                onChange={(e) => setFormData({ ...formData, is_featured: e.target.checked })}
                className="w-4 h-4 rounded text-purple-600 focus:ring-purple-500 bg-surface border-surface-border"
              />
              <label htmlFor="is_featured" className="text-xs font-bold text-white cursor-pointer">
                Feature on Home Banner
              </label>
            </div>
          </div>

          <div className="flex items-center space-x-3 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => navigate('/admin/content')}
              className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl bg-surface hover:bg-surface-elevated text-xs font-semibold text-gray-400 hover:text-white border border-surface-border transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={uploading}
              className="flex-1 sm:flex-none px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-lg shadow-purple-900/30 transition-all disabled:opacity-50"
            >
              {uploading ? 'Processing & Ingesting...' : 'Upload Video'}
            </button>
          </div>
        </div>

      </form>

    </div>
  );
}
