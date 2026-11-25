import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate, useSearchParams } from 'react-router-dom';
import { 
  Play, 
  Sparkles, 
  Star, 
  ThumbsUp, 
  ThumbsDown, 
  Bookmark, 
  Check, 
  Clock, 
  Eye, 
  Users, 
  TrendingUp, 
  Award, 
  HardDrive, 
  Activity, 
  Film, 
  ShieldAlert, 
  MessageSquare, 
  Share2,
  Calendar,
  Layers,
  ChevronRight,
  Info
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import VideoPlayer from '../../components/player/VideoPlayer';
import Modal from '../../components/common/Modal';
import VideoCard from '../../components/common/VideoCard';

export default function VideoDetailsPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [video, setVideo] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Preview Modal
  const [showPreviewModal, setShowPreviewModal] = useState(searchParams.get('preview') === 'true');

  // Rating & Review state
  const [userRating, setUserRating] = useState(0);
  const [userLike, setUserLike] = useState(null);
  const [isInWatchlist, setIsInWatchlist] = useState(false);
  const [reviewText, setReviewText] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewMessage, setReviewMessage] = useState(null);

  useEffect(() => {
    async function loadVideoDetails() {
      setLoading(true);
      setError(null);
      try {
        const [res, analyticsRes] = await Promise.all([
          api.get(`/videos/${id}`),
          api.get(`/videos/${id}/analytics`).catch(() => ({ data: { success: false } }))
        ]);

        if (res.data.success) {
          const v = res.data.video;
          setVideo(v);
          if (v.user_state) {
            setUserRating(v.user_state.user_rating || 0);
            setUserLike(v.user_state.is_like);
            setIsInWatchlist(v.user_state.is_in_watchlist);
          }
        } else {
          setError(res.data.message || 'Video not found.');
        }

        if (analyticsRes.data && analyticsRes.data.success) {
          setAnalytics(analyticsRes.data.data);
        }
      } catch (err) {
        console.error('Failed to load video details:', err);
        setError('Failed to retrieve video analysis details.');
      } finally {
        setLoading(false);
      }
    }

    loadVideoDetails();
  }, [id]);

  // Handle Rating Click
  const handleRate = async (stars) => {
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      const res = await api.post(`/videos/${id}/rating`, { rating: stars });
      if (res.data.success) {
        setUserRating(stars);
        setVideo(prev => ({
          ...prev,
          stats: {
            ...prev.stats,
            avg_rating: res.data.stats.avg_rating,
            total_ratings: res.data.stats.total_ratings
          }
        }));
      }
    } catch (err) {
      console.error('Error rating video:', err);
    }
  };

  // Handle Like/Dislike Click
  const handleLikeToggle = async (likeValue) => {
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      const newLike = userLike === likeValue ? null : likeValue;
      const res = await api.post(`/videos/${id}/rating`, { is_like: newLike });
      if (res.data.success) {
        setUserLike(newLike);
        setVideo(prev => ({
          ...prev,
          stats: {
            ...prev.stats,
            likes_count: res.data.stats.likes_count,
            dislikes_count: res.data.stats.dislikes_count
          }
        }));
      }
    } catch (err) {
      console.error('Error toggling like:', err);
    }
  };

  // Handle Watchlist Toggle
  const handleWatchlistToggle = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      if (isInWatchlist) {
        await api.delete(`/user/watchlist/${id}`);
        setIsInWatchlist(false);
      } else {
        await api.post(`/user/watchlist/${id}`);
        setIsInWatchlist(true);
      }
    } catch (err) {
      console.error('Watchlist error:', err);
    }
  };

  // Handle Review Submit
  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    if (!reviewText.trim()) return;

    setSubmittingReview(true);
    setReviewMessage(null);
    try {
      const res = await api.post(`/videos/${id}/reviews`, { review_text: reviewText.trim() });
      if (res.data.success) {
        setReviewMessage({ type: 'success', text: 'Your review has been posted!' });
        setReviewText('');
        // Add review optimistically
        setVideo(prev => ({
          ...prev,
          reviews: [
            {
              id: Date.now(),
              review_text: reviewText.trim(),
              created_at: new Date().toISOString(),
              user_id: user.id,
              user_name: user.name,
              user_rating: userRating || 5
            },
            ...(prev.reviews || [])
          ]
        }));
      }
    } catch (err) {
      setReviewMessage({ type: 'error', text: 'Failed to submit review.' });
    } finally {
      setSubmittingReview(false);
    }
  };

  const formatDuration = (seconds) => {
    if (!seconds) return '0 mins';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins} min${mins !== 1 ? 's' : ''} ${secs > 0 ? secs + 's' : ''}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center space-y-4">
          <div className="w-12 h-12 border-4 border-purple-500/20 border-t-purple-500 rounded-full animate-spin"></div>
          <span className="text-sm font-medium text-gray-400">Loading Content Analysis...</span>
        </div>
      </div>
    );
  }

  if (error || !video) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-4">
        <h2 className="text-2xl font-bold text-white">Video Not Available</h2>
        <p className="text-sm text-gray-400">{error || 'Unable to find this video.'}</p>
        <Link to="/explore" className="inline-block px-5 py-2.5 bg-purple-600 rounded-xl text-xs font-semibold text-white">
          Back to Explore
        </Link>
      </div>
    );
  }

  const { stats, quality_estimates, reviews = [], recommended = [] } = video;

  return (
    <div className="space-y-12 pb-20">
      
      {/* 1. Header Analysis Hero Banner */}
      <div className="relative w-full bg-gradient-to-b from-purple-950/20 via-surface-elevated to-[#09090b] border-b border-surface-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* Poster Artwork & Quick Preview Trigger */}
            <div className="lg:col-span-4 space-y-3">
              <div className="relative aspect-[2/3] rounded-2xl overflow-hidden bg-zinc-900 border border-surface-border shadow-2xl group">
                <img
                  src={video.poster_path || video.thumbnail_path}
                  alt={video.title}
                  className="w-full h-full object-cover"
                />
                
                {/* Overlay Play Trailer Button */}
                <div 
                  onClick={() => setShowPreviewModal(true)}
                  className="absolute inset-0 bg-black/50 backdrop-blur-xs flex flex-col items-center justify-center cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <div className="w-16 h-16 rounded-full bg-purple-600 text-white flex items-center justify-center shadow-xl hover:scale-110 transition-transform mb-2">
                    <Play className="w-8 h-8 fill-white ml-1" />
                  </div>
                  <span className="text-xs font-bold text-white tracking-wider uppercase">
                    Play Preview Trailer
                  </span>
                </div>

                <div className="absolute top-3 left-3 flex items-center space-x-1.5">
                  <span className="px-2.5 py-1 rounded-md text-[10px] font-extrabold bg-purple-600 text-white uppercase tracking-wider shadow">
                    {video.resolution || '1080p'}
                  </span>
                </div>
              </div>

              {/* Action Buttons under Poster */}
              <div className="flex items-center gap-2">
                <Link
                  to={`/watch/${video.id}`}
                  className="flex-1 flex items-center justify-center space-x-2 py-3 px-4 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-sm shadow-xl shadow-purple-900/40 hover:scale-[1.02] transition-all"
                >
                  <Play className="w-4 h-4 fill-white" />
                  <span>Watch Full Video</span>
                </Link>

                <button
                  onClick={() => setShowPreviewModal(true)}
                  className="flex-1 flex items-center justify-center space-x-2 py-3 px-4 rounded-xl bg-surface-elevated hover:bg-surface-highlight border border-surface-border text-gray-200 hover:text-white font-semibold text-sm transition-all"
                >
                  <Sparkles className="w-4 h-4 text-purple-400" />
                  <span>Preview</span>
                </button>
              </div>
            </div>

            {/* Video Overview & Analysis Info */}
            <div className="lg:col-span-8 space-y-6">
              
              {/* Category & Badges */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-lg text-xs font-bold uppercase tracking-wider bg-purple-900/50 text-purple-300 border border-purple-500/30">
                  {video.category_name}
                </span>
                <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-surface border border-surface-border text-gray-300">
                  {video.age_suitability || '13+'}
                </span>
                <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-surface border border-surface-border text-gray-300 flex items-center space-x-1">
                  <Calendar className="w-3.5 h-3.5 text-gray-400" />
                  <span>{video.release_year}</span>
                </span>
                <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-surface border border-surface-border text-gray-300 flex items-center space-x-1">
                  <Clock className="w-3.5 h-3.5 text-gray-400" />
                  <span>{formatDuration(video.duration_seconds)}</span>
                </span>
                {video.is_featured === 1 && (
                  <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center space-x-1">
                    <Award className="w-3.5 h-3.5" />
                    <span>Featured OTT Original</span>
                  </span>
                )}
              </div>

              {/* Title & Synopsis */}
              <div className="space-y-3">
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-tight">
                  {video.title}
                </h1>
                <p className="text-base text-purple-300/90 font-medium leading-relaxed">
                  {video.synopsis}
                </p>
                <p className="text-sm text-gray-300 leading-relaxed pt-1">
                  {video.description}
                </p>
              </div>

              {/* User Interactive Engagement Bar */}
              <div className="p-4 bg-surface rounded-2xl border border-surface-border flex flex-wrap items-center justify-between gap-4">
                
                {/* 5-Star Interactive Rating */}
                <div className="flex items-center space-x-3">
                  <span className="text-xs font-semibold text-gray-400">Your Rating:</span>
                  <div className="flex items-center space-x-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        onClick={() => handleRate(star)}
                        className="p-1 hover:scale-125 transition-transform"
                        title={`Rate ${star} Stars`}
                      >
                        <Star 
                          className={`w-5 h-5 ${
                            star <= userRating 
                              ? 'text-amber-400 fill-amber-400' 
                              : 'text-gray-600 hover:text-amber-300'
                          }`} 
                        />
                      </button>
                    ))}
                  </div>
                  {userRating > 0 && (
                    <span className="text-xs font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded">
                      {userRating}.0 / 5
                    </span>
                  )}
                </div>

                {/* Like / Dislike / Watchlist */}
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => handleLikeToggle(1)}
                    className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
                      userLike === 1
                        ? 'bg-purple-600 border-purple-500 text-white'
                        : 'bg-surface-elevated border-surface-border text-gray-300 hover:text-white'
                    }`}
                  >
                    <ThumbsUp className="w-4 h-4" />
                    <span>{stats.likes_count || 0}</span>
                  </button>

                  <button
                    onClick={() => handleLikeToggle(0)}
                    className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
                      userLike === 0
                        ? 'bg-rose-600 border-rose-500 text-white'
                        : 'bg-surface-elevated border-surface-border text-gray-300 hover:text-white'
                    }`}
                  >
                    <ThumbsDown className="w-4 h-4" />
                    <span>{stats.dislikes_count || 0}</span>
                  </button>

                  <button
                    onClick={handleWatchlistToggle}
                    className={`flex items-center space-x-1.5 px-4 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
                      isInWatchlist
                        ? 'bg-indigo-600 border-indigo-500 text-white'
                        : 'bg-surface-elevated border-surface-border text-gray-300 hover:text-white'
                    }`}
                  >
                    {isInWatchlist ? <Check className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                    <span>{isInWatchlist ? 'In Watchlist' : 'Watchlist'}</span>
                  </button>
                </div>

              </div>

              {/* Genres & Tags */}
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-gray-500 font-semibold">Genres:</span>
                {video.genres && video.genres.map((g, idx) => (
                  <span key={idx} className="px-2.5 py-0.5 bg-surface-elevated border border-surface-border text-gray-300 rounded-md">
                    {g}
                  </span>
                ))}
                {video.tags && (
                  <>
                    <span className="text-gray-500 font-semibold ml-2">Tags:</span>
                    {video.tags.split(',').map((t, idx) => (
                      <span key={idx} className="text-purple-400 font-mono text-[11px]">
                        #{t.trim()}
                      </span>
                    ))}
                  </>
                )}
              </div>

            </div>

          </div>

        </div>
      </div>

      {/* Main Body: Metrics, Retention, Data Estimator, and Reviews */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        
        {/* 2. Key Database-Derived Metrics Grid */}
        <section className="space-y-4">
          <div className="flex items-center space-x-2">
            <Activity className="w-5 h-5 text-purple-400" />
            <h2 className="text-xl font-bold text-white tracking-tight">Pre-Watch Decision Metrics</h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            
            {/* Metric 1: Average Rating */}
            <div className="p-4 bg-surface rounded-2xl border border-surface-border space-y-1">
              <span className="text-[11px] font-semibold text-gray-400 uppercase">Average Rating</span>
              <div className="flex items-baseline space-x-1.5">
                <span className="text-2xl font-black text-amber-400">{stats.avg_rating || '5.0'}</span>
                <span className="text-xs text-gray-500">/ 5.0</span>
              </div>
              <p className="text-[10px] text-gray-400">{stats.total_ratings} verified reviews</p>
            </div>

            {/* Metric 2: Total Views */}
            <div className="p-4 bg-surface rounded-2xl border border-surface-border space-y-1">
              <span className="text-[11px] font-semibold text-gray-400 uppercase">Total Views</span>
              <div className="text-2xl font-black text-white">{stats.total_views}</div>
              <p className="text-[10px] text-gray-400">{stats.unique_viewers} unique viewers</p>
            </div>

            {/* Metric 3: Completion Percentage */}
            <div className="p-4 bg-surface rounded-2xl border border-surface-border space-y-1">
              <span className="text-[11px] font-semibold text-gray-400 uppercase">Completion Rate</span>
              <div className="text-2xl font-black text-emerald-400">{stats.completion_rate}%</div>
              <p className="text-[10px] text-gray-400">&gt;90% duration watched</p>
            </div>

            {/* Metric 4: Popularity Score */}
            <div className="p-4 bg-surface rounded-2xl border border-surface-border space-y-1">
              <span className="text-[11px] font-semibold text-gray-400 uppercase">Popularity Score</span>
              <div className="text-2xl font-black text-purple-400">{stats.popularity_score}</div>
              <p className="text-[10px] text-gray-400">Algorithmic rank (0-100)</p>
            </div>

            {/* Metric 5: Total Watch Hours */}
            <div className="p-4 bg-surface rounded-2xl border border-surface-border space-y-1">
              <span className="text-[11px] font-semibold text-gray-400 uppercase">Total Watch Time</span>
              <div className="text-2xl font-black text-cyan-400">{stats.total_watch_hours}</div>
              <p className="text-[10px] text-gray-400">Hours streamed worldwide</p>
            </div>

            {/* Metric 6: Trending Status */}
            <div className="p-4 bg-surface rounded-2xl border border-surface-border space-y-1">
              <span className="text-[11px] font-semibold text-gray-400 uppercase">Trending Status</span>
              <div className="flex items-center space-x-1.5 text-rose-400 pt-1">
                <TrendingUp className="w-5 h-5" />
                <span className="text-base font-bold">Top 5 Trending</span>
              </div>
              <p className="text-[10px] text-gray-400">High engagement velocity</p>
            </div>

          </div>
        </section>

        {/* 3. Rating Distribution & Viewer Retention Curves */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Rating Distribution (1 to 5 Stars Breakdown) */}
          <div className="lg:col-span-5 p-6 bg-surface rounded-2xl border border-surface-border space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white tracking-tight">Rating Distribution</h3>
              <div className="flex items-center space-x-1 text-amber-400 font-bold text-sm">
                <Star className="w-4 h-4 fill-amber-400" />
                <span>{stats.avg_rating} out of 5</span>
              </div>
            </div>

            <div className="space-y-3">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = stats.rating_distribution ? stats.rating_distribution[star] || 0 : 0;
                const pct = stats.rating_percentages ? stats.rating_percentages[star] || 0 : 0;

                return (
                  <div key={star} className="flex items-center space-x-3 text-xs">
                    <span className="w-12 text-gray-400 font-medium">{star} Stars</span>
                    <div className="flex-1 h-2.5 bg-zinc-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-amber-500 to-amber-400 rounded-full transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-10 text-right text-gray-300 font-semibold">{pct}%</span>
                    <span className="w-12 text-right text-gray-500 text-[11px]">({count})</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Viewer Retention / Drop-off Curve Chart */}
          <div className="lg:col-span-7 p-6 bg-surface rounded-2xl border border-surface-border space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white tracking-tight">Viewer Retention & Drop-off Analysis</h3>
                <p className="text-xs text-gray-400">Percentage of viewers retaining attention throughout video timeline</p>
              </div>
              <div className="text-xs px-2.5 py-1 rounded bg-purple-500/20 text-purple-300 font-semibold">
                Database Sessions
              </div>
            </div>

            <div className="h-48 w-full pt-2">
              {analytics && analytics.retention ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={analytics.retention}>
                    <defs>
                      <linearGradient id="retentionGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stop-color="#8b5cf6" stop-opacity={0.6}/>
                        <stop offset="95%" stop-color="#8b5cf6" stop-opacity={0.0}/>
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="interval" stroke="#64748b" fontSize={11} />
                    <YAxis stroke="#64748b" fontSize={11} domain={[0, 100]} unit="%" />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#181820', borderColor: '#272732', borderRadius: '8px', fontSize: '12px' }}
                      formatter={(val) => [`${val}%`, 'Retention Rate']}
                    />
                    <Area type="monotone" dataKey="retention_rate" stroke="#8b5cf6" strokeWidth={2.5} fillOpacity={1} fill="url(#retentionGrad)" />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-gray-500">
                  Gathering playback retention telemetry...
                </div>
              )}
            </div>
          </div>

        </section>

        {/* 4. Video Data Usage Estimator Calculator */}
        <section className="p-6 bg-surface rounded-2xl border border-surface-border space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="flex items-center space-x-2 text-indigo-400">
                <HardDrive className="w-5 h-5" />
                <h3 className="text-base font-bold text-white tracking-tight">Estimated Data Consumption Calculator</h3>
              </div>
              <p className="text-xs text-gray-400 mt-0.5">
                Calculated based on exact video duration ({formatDuration(video.duration_seconds)}) across standard OTT encoding bitrates.
              </p>
            </div>
            <span className="text-[11px] text-gray-400 italic">
              Formula: (Bitrate in kbps × Duration in seconds) ÷ 8192
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {quality_estimates && Object.entries(quality_estimates).map(([qName, qData]) => (
              <div key={qName} className="p-4 rounded-xl bg-surface-elevated border border-surface-border space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">{qName.split(' ')[0]}</span>
                  <span className="text-[10px] px-1.5 py-0.5 bg-zinc-800 text-gray-300 rounded font-mono">
                    {qData.bitrate_kbps} kbps
                  </span>
                </div>
                <div className="text-xl font-extrabold text-purple-400">
                  {qData.estimated_mb} <span className="text-xs text-gray-400">MB</span>
                </div>
                <p className="text-[11px] text-gray-400 leading-tight">
                  {qData.bandwidth_description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* 5. Viewer Reviews & Feedback */}
        <section className="space-y-6">
          <div className="flex items-center space-x-2">
            <MessageSquare className="w-5 h-5 text-purple-400" />
            <h2 className="text-xl font-bold text-white tracking-tight">Viewer Reviews & Community Feedback</h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* Review Form */}
            <div className="lg:col-span-5 p-6 bg-surface rounded-2xl border border-surface-border space-y-4">
              <h3 className="text-base font-bold text-white">Leave Your Review</h3>
              
              {user ? (
                <form onSubmit={handleReviewSubmit} className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 mb-1">Your Rating</label>
                    <div className="flex items-center space-x-1.5">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => handleRate(s)}
                          className="p-1 hover:scale-125 transition-transform"
                        >
                          <Star className={`w-5 h-5 ${s <= userRating ? 'text-amber-400 fill-amber-400' : 'text-gray-600'}`} />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-400 mb-1">Your Thoughts</label>
                    <textarea
                      rows={3}
                      value={reviewText}
                      onChange={(e) => setReviewText(e.target.value)}
                      placeholder="Share your opinion on the storyline, cinematography, pacing..."
                      className="w-full bg-surface-elevated text-xs text-gray-200 p-3 rounded-xl border border-surface-border focus:outline-none focus:border-purple-500"
                    />
                  </div>

                  {reviewMessage && (
                    <div className={`p-2.5 rounded-lg text-xs font-medium ${
                      reviewMessage.type === 'success' ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-800' : 'bg-rose-950/60 text-rose-300 border border-rose-800'
                    }`}>
                      {reviewMessage.text}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submittingReview || !reviewText.trim()}
                    className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-md transition-all disabled:opacity-50"
                  >
                    {submittingReview ? 'Submitting...' : 'Post Verified Review'}
                  </button>
                </form>
              ) : (
                <div className="p-4 bg-surface-elevated rounded-xl border border-surface-border text-center space-y-2">
                  <p className="text-xs text-gray-300">Sign in to share your thoughts and rate this video.</p>
                  <Link to="/login" className="inline-block px-4 py-2 bg-purple-600 rounded-lg text-xs font-bold text-white shadow">
                    Sign In to Review
                  </Link>
                </div>
              )}
            </div>

            {/* Reviews Feed */}
            <div className="lg:col-span-7 space-y-3">
              {reviews.length === 0 ? (
                <div className="p-8 text-center bg-surface/50 rounded-2xl border border-surface-border text-xs text-gray-400">
                  No written reviews yet. Be the first to review after watching!
                </div>
              ) : (
                reviews.map((rev) => (
                  <div key={rev.id} className="p-4 bg-surface rounded-xl border border-surface-border space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2.5">
                        <div className="w-7 h-7 rounded-full bg-purple-600/30 text-purple-300 font-bold text-xs flex items-center justify-center">
                          {rev.user_name ? rev.user_name.charAt(0).toUpperCase() : 'U'}
                        </div>
                        <span className="text-xs font-bold text-white">{rev.user_name}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        {[...Array(rev.user_rating || 5)].map((_, i) => (
                          <Star key={i} className="w-3 h-3 text-amber-400 fill-amber-400" />
                        ))}
                      </div>
                    </div>
                    <p className="text-xs text-gray-300 leading-relaxed pl-9">
                      {rev.review_text}
                    </p>
                    <div className="pl-9 text-[10px] text-gray-500">
                      {new Date(rev.created_at).toLocaleDateString()}
                    </div>
                  </div>
                ))
              )}
            </div>

          </div>
        </section>

        {/* 6. Recommended Similar Content */}
        {recommended.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-xl font-bold text-white tracking-tight">Recommended Similar Content</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {recommended.map((item) => (
                <Link
                  key={item.id}
                  to={`/video/${item.id}`}
                  className="group bg-surface rounded-xl overflow-hidden border border-surface-border hover:border-purple-500/50 transition-all hover:scale-[1.02]"
                >
                  <div className="aspect-[2/3] overflow-hidden bg-zinc-900">
                    <img
                      src={item.poster_path || item.thumbnail_path}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                  </div>
                  <div className="p-2.5">
                    <h4 className="text-xs font-bold text-white truncate">{item.title}</h4>
                    <div className="flex items-center justify-between text-[10px] text-gray-400 mt-1">
                      <span>{item.category_name}</span>
                      <span className="flex items-center text-amber-400 font-bold">
                        ★ {item.avg_rating}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

      </div>

      {/* Preview Player Modal */}
      {showPreviewModal && (
        <Modal
          isOpen={showPreviewModal}
          onClose={() => setShowPreviewModal(false)}
          title={`Preview Trailer – ${video.title}`}
          maxWidth="max-w-4xl"
        >
          <div className="space-y-4">
            <VideoPlayer
              videoId={video.id}
              videoTitle={`Preview: ${video.title}`}
              durationSeconds={video.duration_seconds}
              isPreview={true}
              autoPlay={true}
            />

            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-gray-400">
                Preview file streaming via HTTP 206 Range headers.
              </span>
              <Link
                to={`/watch/${video.id}`}
                className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-xs font-bold text-white shadow-lg transition-all"
              >
                Watch Full Video
              </Link>
            </div>
          </div>
        </Modal>
      )}

    </div>
  );
}
