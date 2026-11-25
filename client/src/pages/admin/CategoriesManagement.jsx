import React, { useState, useEffect } from 'react';
import { Layers, Plus, Trash2, Edit, Film, Check, AlertCircle } from 'lucide-react';
import api from '../../services/api';
import Modal from '../../components/common/Modal';

export default function CategoriesManagement() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  // New Category Form Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const fetchCategories = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/categories');
      if (res.data.success) {
        setCategories(res.data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!name) return;
    setSaving(true);
    setError(null);
    try {
      const res = await api.post('/admin/categories', { name, slug, description });
      if (res.data.success) {
        setName('');
        setSlug('');
        setDescription('');
        setShowAddModal(false);
        fetchCategories();
      } else {
        setError(res.data.message);
      }
    } catch (err) {
      setError('Failed to create category.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id, catName) => {
    if (!window.confirm(`Delete category "${catName}"? Associated videos will be unlinked.`)) return;
    try {
      await api.delete(`/admin/categories/${id}`);
      setCategories(prev => prev.filter(c => c.id !== id));
    } catch (err) {
      alert('Failed to delete category.');
    }
  };

  return (
    <div className="space-y-8 pb-12">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-surface-border pb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Categories & Genres Management
          </h1>
          <p className="text-xs sm:text-sm text-gray-400 mt-1">
            Organize content taxonomies, browsing channels, and genre tags.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-lg shadow-purple-900/30 transition-all hover:scale-105"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Category</span>
        </button>
      </div>

      {/* Categories Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {categories.map((cat) => (
          <div key={cat.id} className="p-5 bg-surface rounded-2xl border border-surface-border space-y-3 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] px-2 py-0.5 rounded bg-purple-900/40 text-purple-300 font-mono font-bold">
                  /{cat.slug}
                </span>
                <span className="text-xs font-semibold text-gray-400 flex items-center space-x-1">
                  <Film className="w-3.5 h-3.5 text-purple-400" />
                  <span>{cat.video_count || 0} Videos</span>
                </span>
              </div>
              <h3 className="text-base font-bold text-white">{cat.name}</h3>
              <p className="text-xs text-gray-400 leading-relaxed line-clamp-2">
                {cat.description || 'No description provided.'}
              </p>
            </div>

            <div className="pt-3 border-t border-surface-border/60 flex items-center justify-end space-x-2">
              <button
                onClick={() => handleDelete(cat.id, cat.name)}
                className="p-1.5 rounded-lg bg-rose-950/40 text-rose-400 hover:bg-rose-900/40 border border-rose-800/40 transition-colors"
                title="Delete Category"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Add Modal */}
      {showAddModal && (
        <Modal
          isOpen={showAddModal}
          onClose={() => setShowAddModal(false)}
          title="Create New Content Category"
          maxWidth="max-w-md"
        >
          <form onSubmit={handleCreate} className="space-y-4">
            {error && (
              <div className="p-3 rounded-lg bg-rose-950/60 border border-rose-800 text-rose-300 text-xs">
                {error}
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Category Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
                }}
                placeholder="e.g. Anime & Animation"
                className="w-full bg-surface-elevated text-xs text-white p-2.5 rounded-xl border border-surface-border focus:outline-none focus:border-purple-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">URL Slug</label>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="anime-animation"
                className="w-full bg-surface-elevated text-xs text-white p-2.5 rounded-xl border border-surface-border font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Description</label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Brief summary of what this channel features..."
                className="w-full bg-surface-elevated text-xs text-white p-2.5 rounded-xl border border-surface-border"
              />
            </div>
            <div className="pt-2 flex items-center justify-end space-x-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 bg-surface hover:bg-surface-elevated text-xs font-semibold text-gray-400 rounded-xl"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 bg-purple-600 hover:bg-purple-500 text-xs font-bold text-white rounded-xl shadow"
              >
                {saving ? 'Creating...' : 'Create Category'}
              </button>
            </div>
          </form>
        </Modal>
      )}

    </div>
  );
}
