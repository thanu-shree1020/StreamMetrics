import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Play, 
  Sparkles, 
  Flame, 
  Star, 
  Clock, 
  ArrowRight, 
  Check, 
  Bookmark, 
  Activity,
  Layers
} from 'lucide-react';
import api from '../../services/api';
import VideoCard from '../../components/common/VideoCard';
import FeaturedVideoCarousel from '../../components/common/FeaturedVideoCarousel';
import Modal from '../../components/common/Modal';
import VideoPlayer from '../../components/player/VideoPlayer';
import { useAuth } from '../../context/AuthContext';

export default function HomePage() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [featuredVideos, setFeaturedVideos] = useState([]);
  const [trendingVideos, setTrendingVideos] = useState([]);
  const [recentVideos, setRecentVideos] = useState([]);
  const [topRatedVideos, setTopRatedVideos] = useState([]);
  const [continueWatching, setContinueWatching] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  // Preview Modal state
  const [previewVideo, setPreviewVideo] = useState(null);

  useEffect(() => {
    async function loadHomeData() {
      try {
        setLoading(true);
        // Load videos with various sorts
        const [trendingRes, recentRes, ratingRes, catRes] = await Promise.all([
          api.get('/videos?sort=trending&limit=10'),
          api.get('/videos?sort=newest&limit=10'),
          api.get('/videos?sort=rating&limit=10'),
          api.get('/categories')
        ]);

        if (trendingRes.data.success) {
          const vids = trendingRes.data.data;
          setTrendingVideos(vids);
          // Reuse this existing recommendation list, prioritizing videos marked featured.
          const markedFeatured = vids.filter(v => Number(v.is_featured) === 1);
          setFeaturedVideos(markedFeatured.length > 0 ? markedFeatured : vids);
        }

        if (recentRes.data.success) setRecentVideos(recentRes.data.data);
        if (ratingRes.data.success) setTopRatedVideos(ratingRes.data.data);
        if (catRes.data.success) setCategories(catRes.data.data);

        // Load continue watching if user is authenticated
        if (user) {
          try {
            const histRes = await api.get('/user/watch-history');
            if (histRes.data.success) {
              // Only partially watched items
              const unfinished = histRes.data.data.filter(h => h.completion_percentage < 90 && h.last_position_seconds > 0);
              setContinueWatching(unfinished);
            }
          } catch {}
        }
      } catch (err) {
        console.error('Failed to load home data:', err);
      } finally {
        setLoading(false);
      }
    }

    loadHomeData();
  }, [user]);

  const openPreview = (video) => {
    setPreviewVideo(video);
  };

  const closePreview = () => {
    setPreviewVideo(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center space-y-4">
          <div className="w-12 h-12 border-4 border-purple-500/20 border-t-purple-500 rounded-full animate-spin"></div>
          <span className="text-sm font-medium text-gray-400">Loading StreamMetrics OTT...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-12 pb-16">
      
      {/* 1. Featured Videos Carousel */}
      <FeaturedVideoCarousel videos={featuredVideos} onPreview={openPreview} />

      {/* Main Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        
        {/* 2. Continue Watching (if logged in & has progress) */}
        {continueWatching.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Clock className="w-5 h-5 text-purple-400" />
                <h2 className="text-xl font-bold text-white tracking-tight">Continue Watching</h2>
              </div>
              <Link to="/history" className="text-xs font-semibold text-purple-400 hover:text-purple-300 flex items-center space-x-1">
                <span>View History</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {continueWatching.map((item) => (
                <div 
                  key={item.history_id}
                  onClick={() => navigate(`/watch/${item.video_id}?t=${item.last_position_seconds}`)}
                  className="group relative bg-surface-elevated border border-surface-border rounded-xl overflow-hidden cursor-pointer hover:border-purple-500/50 transition-all hover:scale-[1.02]"
                >
                  <div className="aspect-video relative overflow-hidden bg-zinc-900">
                    <img 
                      src={item.thumbnail_path || item.poster_path} 
                      alt={item.title} 
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <div className="w-10 h-10 rounded-full bg-purple-600 text-white flex items-center justify-center shadow-lg">
                        <Play className="w-5 h-5 fill-white ml-0.5" />
                      </div>
                    </div>
                    {/* Progress Bar overlay */}
                    <div className="absolute bottom-0 inset-x-0 h-1.5 bg-zinc-800">
                      <div 
                        className="h-full bg-purple-500" 
                        style={{ width: `${item.completion_percentage}%` }}
                      />
                    </div>
                  </div>
                  <div className="p-3">
                    <h4 className="text-sm font-bold text-white truncate">{item.title}</h4>
                    <div className="flex items-center justify-between text-xs text-gray-400 mt-1">
                      <span>{item.category_name}</span>
                      <span className="text-purple-400 font-semibold">{Math.round(item.completion_percentage)}% watched</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 3. Popular Categories Navigation Chips */}
        <section className="space-y-4">
          <div className="flex items-center space-x-2">
            <Layers className="w-5 h-5 text-indigo-400" />
            <h2 className="text-xl font-bold text-white tracking-tight">Browse by Category</h2>
          </div>
          <div className="flex items-center gap-2.5 overflow-x-auto pb-2 scrollbar-none">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/categories?selected=${cat.slug}`}
                className="px-4 py-2 rounded-xl bg-surface-elevated hover:bg-surface-highlight border border-surface-border hover:border-purple-500/50 text-xs font-semibold text-gray-300 hover:text-white whitespace-nowrap transition-all shadow-sm flex items-center space-x-2"
              >
                <span>{cat.name}</span>
                {cat.video_count > 0 && (
                  <span className="px-1.5 py-0.2 bg-purple-500/20 text-purple-300 text-[10px] rounded-full">
                    {cat.video_count}
                  </span>
                )}
              </Link>
            ))}
          </div>
        </section>

        {/* 4. Trending Now Videos */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Flame className="w-5 h-5 text-rose-500" />
              <h2 className="text-xl font-bold text-white tracking-tight">Trending Now on StreamMetrics</h2>
            </div>
            <Link to="/explore?sort=trending" className="text-xs font-semibold text-purple-400 hover:text-purple-300 flex items-center space-x-1">
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {trendingVideos.slice(0, 4).map((v) => (
              <VideoCard 
                key={v.id} 
                video={v} 
                onPreviewClick={openPreview} 
              />
            ))}
          </div>
        </section>

        {/* 5. Top-Rated Cinematic Experiences */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Star className="w-5 h-5 text-amber-400 fill-amber-400" />
              <h2 className="text-xl font-bold text-white tracking-tight">Top-Rated Content</h2>
            </div>
            <Link to="/explore?sort=rating" className="text-xs font-semibold text-purple-400 hover:text-purple-300 flex items-center space-x-1">
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {topRatedVideos.slice(0, 4).map((v) => (
              <VideoCard 
                key={v.id} 
                video={v} 
                onPreviewClick={openPreview} 
              />
            ))}
          </div>
        </section>

        {/* 6. Recently Uploaded */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Sparkles className="w-5 h-5 text-cyan-400" />
              <h2 className="text-xl font-bold text-white tracking-tight">Recently Added</h2>
            </div>
            <Link to="/explore?sort=newest" className="text-xs font-semibold text-purple-400 hover:text-purple-300 flex items-center space-x-1">
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {recentVideos.slice(0, 4).map((v) => (
              <VideoCard 
                key={v.id} 
                video={v} 
                onPreviewClick={openPreview} 
              />
            ))}
          </div>
        </section>

      </div>

      {/* Quick Preview Trailer Modal */}
      {previewVideo && (
        <Modal
          isOpen={!!previewVideo}
          onClose={closePreview}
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

            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-2">
              <div>
                <h4 className="text-base font-bold text-white">{previewVideo.title}</h4>
                <p className="text-xs text-gray-400 mt-1 max-w-xl">{previewVideo.synopsis}</p>
              </div>
              <div className="flex items-center space-x-3 flex-shrink-0">
                <Link
                  to={`/video/${previewVideo.id}`}
                  onClick={closePreview}
                  className="px-4 py-2 rounded-xl bg-surface border border-surface-border text-xs font-semibold text-gray-200 hover:text-white transition-colors"
                >
                  Full Content Analysis
                </Link>
                <Link
                  to={`/watch/${previewVideo.id}`}
                  onClick={closePreview}
                  className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-xs font-bold text-white shadow-lg transition-all"
                >
                  Watch Now
                </Link>
              </div>
            </div>
          </div>
        </Modal>
      )}

    </div>
  );
}
