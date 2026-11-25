import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Film, 
  UploadCloud, 
  Search, 
  Filter, 
  Eye, 
  Star, 
  Trash2, 
  Edit, 
  CheckCircle, 
  XCircle, 
  Play, 
  ExternalLink,
  Plus
} from 'lucide-react';
import api from '../../services/api';
import Modal from '../../components/common/Modal';

export default function ContentManagement() {
  const [videos, setVideos] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  // Edit Video Modal state
  const [editingVideo, setEditingVideo] = useState(null);
  const [editFormData, setEditFormData] = useState({});
  const [savingEdit, setSavingEdit] = useState(false);

  const fetchVideos = async (showLoading = true) => {
    if (showLoading) setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (statusFilter) params.append('status', statusFilter);
      if (categoryFilter) params.append('category', categoryFilter);

      const res = await api.get(`/admin/videos?${params.toString()}`);
      if (res.data.success) {
        setVideos(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load videos:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVideos();
    api.get('/categories').then(res => {
      if (res.data.success) setCategories(res.data.data);
    }).catch(() => {});
    const refreshInterval = setInterval(() => fetchVideos(false), 15000);
    return () => clearInterval(refreshInterval);
  }, [search, statusFilter, categoryFilter]);

  // Publish / Unpublish handler
  const handleTogglePublish = async (video) => {
    try {
      if (video.status === 'published') {
        await api.put(`/admin/videos/${video.id}/unpublish`);
      } else {
        await api.put(`/admin/videos/${video.id}/publish`);
      }
      fetchVideos();
    } catch (err) {
      console.error('Failed to change publish status:', err);
    }
  };

  // Delete video handler
  const handleDelete = async (videoId, title) => {
    if (!window.confirm(`Are you sure you want to permanently delete "${title}" and its media files?`)) {
      return;
    }
    try {
      await api.delete(`/admin/videos/${videoId}`);
      setVideos(prev => prev.filter(v => v.id !== videoId));
    } catch (err) {
      alert('Failed to delete video.');
    }
  };

  // Open Edit Modal
  const handleEditClick = (video) => {
    setEditingVideo(video);
    setEditFormData({
      title: video.title,
      synopsis: video.synopsis || '',
      description: video.description || '',
      category_id: video.category_id || '',
      language: video.language || 'English',
      release_year: video.release_year || 2025,
      duration_seconds: video.duration_seconds || 0,
      age_suitability: video.age_suitability || '13+',
      tags: video.tags || '',
      is_featured: video.is_featured === 1,
      status: video.status,
      resolution: video.resolution || '1080p',
      bitrate_kbps: video.bitrate_kbps || 4800
    });
  };

  // Save Edit Form
  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setSavingEdit(true);
    try {
      const res = await api.put(`/admin/videos/${editingVideo.id}`, editFormData);
      if (res.data.success) {
        setEditingVideo(null);
        fetchVideos();
      }
    } catch (err) {
      alert('Failed to update video.');
    } finally {
      setSavingEdit(false);
    }
  };

  const formatDuration = (sec) => {
    if (!sec) return '0m';
    const mins = Math.floor(sec / 60);
    return `${mins}m`;
  };

  return (
    <div className="space-y-8 pb-12">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-surface-border pb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Content Management Studio
          </h1>
          <p className="text-xs sm:text-sm text-gray-400 mt-1">
            Manage your video library, stream URLs, metadata, and publishing status.
          </p>
        </div>

        <Link
          to="/admin/upload"
          className="flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-lg shadow-purple-900/30 transition-all hover:scale-105"
        >
          <Plus className="w-4 h-4" />
          <span>Upload New Video</span>
        </Link>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 bg-surface rounded-2xl border border-surface-border flex flex-col md:flex-row items-center justify-between gap-4">
        
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search titles or tags..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-surface-elevated text-xs text-gray-200 pl-9 pr-4 py-2 rounded-xl border border-surface-border focus:outline-none focus:border-purple-500"
          />
        </div>

        <div className="flex items-center space-x-3 w-full md:w-auto">
          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-surface-elevated text-xs text-gray-200 py-2 px-3 rounded-xl border border-surface-border focus:outline-none focus:border-purple-500"
          >
            <option value="">All Statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="unpublished">Unpublished</option>
          </select>

          {/* Category Filter */}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="bg-surface-elevated text-xs text-gray-200 py-2 px-3 rounded-xl border border-surface-border focus:outline-none focus:border-purple-500"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>

      </div>

      {/* Videos Management Table */}
      <div className="bg-surface rounded-2xl border border-surface-border overflow-hidden">
        {loading ? (
          <div className="py-20 flex justify-center">
            <div className="w-10 h-10 border-4 border-purple-500/20 border-t-purple-500 rounded-full animate-spin"></div>
          </div>
        ) : videos.length === 0 ? (
          <div className="py-20 text-center space-y-2">
            <Film className="w-12 h-12 text-gray-600 mx-auto" />
            <h3 className="text-sm font-bold text-gray-300">No videos found</h3>
            <p className="text-xs text-gray-500">Upload your first video to start delivery.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-surface-border bg-surface-elevated/50 text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                  <th className="py-3.5 px-4">Video Title</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Views</th>
                  <th className="py-3.5 px-4">Rating</th>
                  <th className="py-3.5 px-4">Duration & Res</th>
                  <th className="py-3.5 px-4">Bandwidth</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border/60 text-xs">
                {videos.map((vid) => (
                  <tr key={vid.id} className="hover:bg-surface-elevated/40 transition-colors">
                    
                    {/* Title with poster */}
                    <td className="py-3 px-4">
                      <div className="flex items-center space-x-3">
                        <img
                          src={vid.poster_path || vid.thumbnail_path}
                          alt={vid.title}
                          className="w-10 h-14 object-cover rounded bg-zinc-800 flex-shrink-0"
                        />
                        <div className="min-w-0">
                          <Link to={`/video/${vid.id}`} className="font-bold text-white hover:text-purple-300 truncate block">
                            {vid.title}
                          </Link>
                          <span className="text-[10px] text-gray-400">
                            {vid.release_year} • {vid.age_suitability}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Category */}
                    <td className="py-3 px-4 font-medium text-gray-300">
                      {vid.category_name || 'Unassigned'}
                    </td>

                    {/* Status badge */}
                    <td className="py-3 px-4">
                      <span className={`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                        vid.status === 'published' 
                          ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-800/40' 
                          : vid.status === 'draft'
                          ? 'bg-amber-950/60 text-amber-400 border border-amber-800/40'
                          : 'bg-zinc-800 text-gray-400 border border-zinc-700'
                      }`}>
                        {vid.status}
                      </span>
                    </td>

                    {/* Views */}
                    <td className="py-3 px-4 font-semibold text-white">
                      {vid.total_views || 0}
                    </td>

                    {/* Rating */}
                    <td className="py-3 px-4">
                      <div className="flex items-center space-x-1 font-bold text-amber-400">
                        <Star className="w-3.5 h-3.5 fill-amber-400" />
                        <span>{vid.avg_rating || '5.0'}</span>
                        <span className="text-[10px] text-gray-500 font-normal">({vid.total_ratings || 0})</span>
                      </div>
                    </td>

                    {/* Duration & Resolution */}
                    <td className="py-3 px-4 text-gray-300">
                      <div>{formatDuration(vid.duration_seconds)}</div>
                      <div className="text-[10px] text-gray-500">{vid.resolution || '1080p'}</div>
                    </td>

                    {/* Bandwidth */}
                    <td className="py-3 px-4 font-mono text-purple-300">
                      {vid.bandwidth_mb || 0} MB
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <button
                          onClick={() => handleTogglePublish(vid)}
                          title={vid.status === 'published' ? 'Unpublish' : 'Publish'}
                          className={`p-1.5 rounded-lg border transition-colors ${
                            vid.status === 'published' 
                              ? 'bg-emerald-950/40 text-emerald-400 border-emerald-800/40 hover:bg-emerald-900/40' 
                              : 'bg-zinc-800 text-gray-300 border-zinc-700 hover:bg-zinc-700'
                          }`}
                        >
                          {vid.status === 'published' ? <CheckCircle className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                        </button>

                        <button
                          onClick={() => handleEditClick(vid)}
                          title="Edit Metadata"
                          className="p-1.5 rounded-lg bg-surface-elevated text-gray-300 hover:text-white border border-surface-border transition-colors"
                        >
                          <Edit className="w-4 h-4" />
                        </button>

                        <Link
                          to={`/watch/${vid.id}`}
                          title="Test Stream Playback"
                          className="p-1.5 rounded-lg bg-purple-950/40 text-purple-300 hover:bg-purple-900/40 border border-purple-800/40 transition-colors"
                        >
                          <Play className="w-4 h-4 fill-purple-300" />
                        </Link>

                        <button
                          onClick={() => handleDelete(vid.id, vid.title)}
                          title="Delete Permanently"
                          className="p-1.5 rounded-lg bg-rose-950/40 text-rose-400 hover:bg-rose-900/40 border border-rose-800/40 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>

                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit Video Modal */}
      {editingVideo && (
        <Modal
          isOpen={!!editingVideo}
          onClose={() => setEditingVideo(null)}
          title={`Edit Video Details – ${editingVideo.title}`}
          maxWidth="max-w-3xl"
        >
          <form onSubmit={handleSaveEdit} className="space-y-4">
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-gray-400 mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={editFormData.title}
                  onChange={(e) => setEditFormData({ ...editFormData, title: e.target.value })}
                  className="w-full bg-surface-elevated text-xs text-white p-2.5 rounded-xl border border-surface-border focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-400 mb-1">Category</label>
                <select
                  value={editFormData.category_id}
                  onChange={(e) => setEditFormData({ ...editFormData, category_id: e.target.value })}
                  className="w-full bg-surface-elevated text-xs text-white p-2.5 rounded-xl border border-surface-border focus:outline-none focus:border-purple-500"
                >
                  <option value="">Select Category</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-400 mb-1">Publishing Status</label>
                <select
                  value={editFormData.status}
                  onChange={(e) => setEditFormData({ ...editFormData, status: e.target.value })}
                  className="w-full bg-surface-elevated text-xs text-white p-2.5 rounded-xl border border-surface-border focus:outline-none focus:border-purple-500"
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                  <option value="unpublished">Unpublished</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-gray-400 mb-1">Short Synopsis</label>
                <input
                  type="text"
                  value={editFormData.synopsis}
                  onChange={(e) => setEditFormData({ ...editFormData, synopsis: e.target.value })}
                  className="w-full bg-surface-elevated text-xs text-white p-2.5 rounded-xl border border-surface-border focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-gray-400 mb-1">Full Description</label>
                <textarea
                  rows={3}
                  value={editFormData.description}
                  onChange={(e) => setEditFormData({ ...editFormData, description: e.target.value })}
                  className="w-full bg-surface-elevated text-xs text-white p-2.5 rounded-xl border border-surface-border focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-400 mb-1">Resolution</label>
                <input
                  type="text"
                  value={editFormData.resolution}
                  onChange={(e) => setEditFormData({ ...editFormData, resolution: e.target.value })}
                  className="w-full bg-surface-elevated text-xs text-white p-2.5 rounded-xl border border-surface-border"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-400 mb-1">Bitrate (kbps)</label>
                <input
                  type="number"
                  value={editFormData.bitrate_kbps}
                  onChange={(e) => setEditFormData({ ...editFormData, bitrate_kbps: e.target.value })}
                  className="w-full bg-surface-elevated text-xs text-white p-2.5 rounded-xl border border-surface-border"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-surface-border flex items-center justify-end space-x-3">
              <button
                type="button"
                onClick={() => setEditingVideo(null)}
                className="px-4 py-2 bg-surface hover:bg-surface-elevated text-xs font-semibold text-gray-400 rounded-xl"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="px-5 py-2 bg-purple-600 hover:bg-purple-500 text-xs font-bold text-white rounded-xl shadow"
              >
                {savingEdit ? 'Saving...' : 'Save Changes'}
              </button>
            </div>

          </form>
        </Modal>
      )}

    </div>
  );
}
