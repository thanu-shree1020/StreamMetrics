import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Layers, Film, Tv, Video, Cpu, GraduationCap, Trophy, Laugh, Music, Clapperboard } from 'lucide-react';
import api from '../../services/api';
import VideoCard from '../../components/common/VideoCard';
import Modal from '../../components/common/Modal';
import VideoPlayer from '../../components/player/VideoPlayer';

// Helper category icons
const CATEGORY_ICONS = {
  'movies': Film,
  'web-series': Tv,
  'documentaries': Video,
  'technology': Cpu,
  'education': GraduationCap,
  'sports': Trophy,
  'entertainment': Laugh,
  'short-films': Clapperboard,
  'music': Music
};

export default function CategoriesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedSlug = searchParams.get('selected') || 'documentaries';

  const [categories, setCategories] = useState([]);
  const [videos, setVideos] = useState([]);
  const [currentCategory, setCurrentCategory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [previewVideo, setPreviewVideo] = useState(null);

  useEffect(() => {
    async function loadCategories() {
      try {
        const res = await api.get('/categories');
        if (res.data.success && res.data.data.length > 0) {
          setCategories(res.data.data);
          const found = res.data.data.find(c => c.slug === selectedSlug) || res.data.data[0];
          setCurrentCategory(found);
        }
      } catch (err) {
        console.error('Error loading categories:', err);
      }
    }
    loadCategories();
  }, [selectedSlug]);

  useEffect(() => {
    async function loadCategoryVideos() {
      if (!currentCategory) return;
      setLoading(true);
      try {
        const res = await api.get(`/videos?category=${currentCategory.slug}`);
        if (res.data.success) {
          setVideos(res.data.data);
        }
      } catch (err) {
        console.error('Error loading category videos:', err);
      } finally {
        setLoading(false);
      }
    }
    loadCategoryVideos();
  }, [currentCategory]);

  const handleSelectCategory = (cat) => {
    setCurrentCategory(cat);
    setSearchParams({ selected: cat.slug });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Page Header */}
      <div>
        <div className="flex items-center space-x-2 text-purple-400 text-xs font-bold uppercase tracking-wider mb-1">
          <Layers className="w-4 h-4" />
          <span>Curated Streams</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          Browse by Category & Genre
        </h1>
        <p className="text-xs sm:text-sm text-gray-400 mt-1">
          Explore specialized content channels curated for cinema, tech engineering, and documentaries.
        </p>
      </div>

      {/* Category Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-9 gap-2">
        {categories.map((cat) => {
          const Icon = CATEGORY_ICONS[cat.slug] || Film;
          const isSelected = currentCategory?.id === cat.id;

          return (
            <button
              key={cat.id}
              onClick={() => handleSelectCategory(cat)}
              className={`flex flex-col items-center justify-center p-3 rounded-xl border text-center transition-all ${
                isSelected
                  ? 'bg-purple-600 border-purple-500 text-white shadow-lg shadow-purple-900/30'
                  : 'bg-surface hover:bg-surface-elevated border-surface-border text-gray-300 hover:text-white'
              }`}
            >
              <Icon className={`w-5 h-5 mb-1.5 ${isSelected ? 'text-white' : 'text-purple-400'}`} />
              <span className="text-xs font-bold truncate w-full">{cat.name}</span>
            </button>
          );
        })}
      </div>

      {/* Active Category Banner */}
      {currentCategory && (
        <div className="p-6 bg-gradient-to-r from-purple-950/40 via-surface-elevated to-surface rounded-2xl border border-surface-border space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-extrabold text-white">{currentCategory.name}</h2>
            <span className="text-xs px-2.5 py-1 rounded-full bg-purple-600/30 text-purple-300 font-semibold border border-purple-500/30">
              {videos.length} Available {videos.length === 1 ? 'Title' : 'Titles'}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-gray-300 max-w-2xl leading-relaxed">
            {currentCategory.description || 'Watch specialized programming, series and films.'}
          </p>
        </div>
      )}

      {/* Videos Grid */}
      {loading ? (
        <div className="py-20 flex justify-center">
          <div className="w-10 h-10 border-4 border-purple-500/20 border-t-purple-500 rounded-full animate-spin"></div>
        </div>
      ) : videos.length === 0 ? (
        <div className="py-16 text-center space-y-2 bg-surface/40 rounded-2xl border border-surface-border">
          <p className="text-sm font-semibold text-gray-300">No videos published under {currentCategory?.name} yet.</p>
          <p className="text-xs text-gray-500">Check back soon or explore other categories.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {videos.map((v) => (
            <VideoCard
              key={v.id}
              video={v}
              onPreviewClick={(vid) => setPreviewVideo(vid)}
            />
          ))}
        </div>
      )}

      {/* Preview Modal */}
      {previewVideo && (
        <Modal
          isOpen={!!previewVideo}
          onClose={() => setPreviewVideo(null)}
          title={`Preview Trailer – ${previewVideo.title}`}
          maxWidth="max-w-4xl"
        >
          <div className="space-y-4">
            <VideoPlayer
              videoId={previewVideo.id}
              videoTitle={`Preview: ${previewVideo.title}`}
              durationSeconds={previewVideo.duration_seconds}
              isPreview={true}
              autoPlay={true}
            />
          </div>
        </Modal>
      )}

    </div>
  );
}
