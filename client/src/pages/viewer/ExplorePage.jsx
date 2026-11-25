import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Filter, SlidersHorizontal, RotateCcw, Compass } from 'lucide-react';
import api from '../../services/api';
import VideoCard from '../../components/common/VideoCard';
import Modal from '../../components/common/Modal';
import VideoPlayer from '../../components/player/VideoPlayer';

export default function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [videos, setVideos] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters state initialized from URL search params
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || '');
  const [selectedLanguage, setSelectedLanguage] = useState(searchParams.get('language') || '');
  const [selectedYear, setSelectedYear] = useState(searchParams.get('year') || '');
  const [minRating, setMinRating] = useState(searchParams.get('rating') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'trending');

  // Preview modal
  const [previewVideo, setPreviewVideo] = useState(null);

  // Load categories
  useEffect(() => {
    async function fetchCategories() {
      try {
        const res = await api.get('/categories');
        if (res.data.success) setCategories(res.data.data);
      } catch (e) {
        console.error(e);
      }
    }
    fetchCategories();
  }, []);

  // Fetch filtered videos
  useEffect(() => {
    async function fetchVideos() {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (search) params.append('search', search);
        if (selectedCategory) params.append('category', selectedCategory);
        if (selectedLanguage) params.append('language', selectedLanguage);
        if (selectedYear) params.append('year', selectedYear);
        if (minRating) params.append('rating', minRating);
        if (sort) params.append('sort', sort);

        const res = await api.get(`/videos?${params.toString()}`);
        if (res.data.success) {
          setVideos(res.data.data);
        }
      } catch (err) {
        console.error('Error fetching explore videos:', err);
      } finally {
        setLoading(false);
      }
    }

    fetchVideos();
  }, [search, selectedCategory, selectedLanguage, selectedYear, minRating, sort]);

  const handleResetFilters = () => {
    setSearch('');
    setSelectedCategory('');
    setSelectedLanguage('');
    setSelectedYear('');
    setMinRating('');
    setSort('trending');
    setSearchParams({});
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-surface-border pb-6">
        <div>
          <div className="flex items-center space-x-2 text-purple-400 text-xs font-bold uppercase tracking-wider mb-1">
            <Compass className="w-4 h-4" />
            <span>Discover Titles</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Explore Catalog
          </h1>
          <p className="text-xs sm:text-sm text-gray-400 mt-1">
            Browse through all published movies, series, documentaries, and tech talks.
          </p>
        </div>

        {/* Search Bar */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search by title, tag, description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-surface-elevated text-sm text-gray-200 placeholder-gray-500 pl-10 pr-4 py-2.5 rounded-xl border border-surface-border focus:outline-none focus:border-purple-500 transition-all shadow-sm"
          />
        </div>
      </div>

      {/* Filter Controls Bar */}
      <div className="p-4 bg-surface rounded-2xl border border-surface-border shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2 text-xs font-bold text-gray-300 uppercase tracking-wider">
            <SlidersHorizontal className="w-4 h-4 text-purple-400" />
            <span>Refine Results</span>
          </div>
          <button
            onClick={handleResetFilters}
            className="flex items-center space-x-1 text-xs text-gray-400 hover:text-white transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Filters</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          
          {/* Category Dropdown */}
          <div>
            <label className="block text-[11px] font-semibold text-gray-400 uppercase mb-1">Category</label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full bg-surface-elevated text-xs text-gray-200 py-2 px-3 rounded-lg border border-surface-border focus:outline-none focus:border-purple-500"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>{c.name}</option>
              ))}
            </select>
          </div>

          {/* Language Dropdown */}
          <div>
            <label className="block text-[11px] font-semibold text-gray-400 uppercase mb-1">Language</label>
            <select
              value={selectedLanguage}
              onChange={(e) => setSelectedLanguage(e.target.value)}
              className="w-full bg-surface-elevated text-xs text-gray-200 py-2 px-3 rounded-lg border border-surface-border focus:outline-none focus:border-purple-500"
            >
              <option value="">All Languages</option>
              <option value="English">English</option>
              <option value="Japanese/English">Japanese/English</option>
              <option value="Spanish">Spanish</option>
              <option value="Hindi">Hindi</option>
            </select>
          </div>

          {/* Release Year */}
          <div>
            <label className="block text-[11px] font-semibold text-gray-400 uppercase mb-1">Release Year</label>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="w-full bg-surface-elevated text-xs text-gray-200 py-2 px-3 rounded-lg border border-surface-border focus:outline-none focus:border-purple-500"
            >
              <option value="">All Years</option>
              <option value="2025">2025</option>
              <option value="2024">2024</option>
              <option value="2023">2023</option>
            </select>
          </div>

          {/* Minimum Rating */}
          <div>
            <label className="block text-[11px] font-semibold text-gray-400 uppercase mb-1">Rating</label>
            <select
              value={minRating}
              onChange={(e) => setMinRating(e.target.value)}
              className="w-full bg-surface-elevated text-xs text-gray-200 py-2 px-3 rounded-lg border border-surface-border focus:outline-none focus:border-purple-500"
            >
              <option value="">Any Rating</option>
              <option value="4.5">★ 4.5 & up</option>
              <option value="4.0">★ 4.0 & up</option>
              <option value="3.0">★ 3.0 & up</option>
            </select>
          </div>

          {/* Sort By */}
          <div>
            <label className="block text-[11px] font-semibold text-gray-400 uppercase mb-1">Sort By</label>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="w-full bg-surface-elevated text-xs text-gray-200 py-2 px-3 rounded-lg border border-surface-border focus:outline-none focus:border-purple-500"
            >
              <option value="trending">Trending Status</option>
              <option value="newest">Recently Uploaded</option>
              <option value="rating">Highest Rated</option>
              <option value="popular">Most Views</option>
            </select>
          </div>

        </div>
      </div>

      {/* Videos Results Grid */}
      {loading ? (
        <div className="py-20 flex justify-center">
          <div className="w-10 h-10 border-4 border-purple-500/20 border-t-purple-500 rounded-full animate-spin"></div>
        </div>
      ) : videos.length === 0 ? (
        <div className="py-20 text-center space-y-3 bg-surface/50 rounded-2xl border border-surface-border">
          <Search className="w-12 h-12 text-gray-600 mx-auto" />
          <h3 className="text-base font-bold text-gray-200">No matching videos found</h3>
          <p className="text-xs text-gray-500 max-w-sm mx-auto">
            Try adjusting your search query, clearing filters, or browsing other categories.
          </p>
          <button
            onClick={handleResetFilters}
            className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold rounded-lg shadow"
          >
            Clear All Filters
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="text-xs text-gray-400 font-medium">
            Showing <span className="text-white font-bold">{videos.length}</span> titles matching your filters
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {videos.map((v) => (
              <VideoCard
                key={v.id}
                video={v}
                onPreviewClick={(vid) => setPreviewVideo(vid)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Quick Preview Modal */}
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
