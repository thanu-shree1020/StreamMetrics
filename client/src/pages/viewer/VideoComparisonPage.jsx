import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  GitCompare, 
  Star, 
  Clock, 
  Eye, 
  ThumbsUp, 
  Activity, 
  Flame, 
  CheckCircle2, 
  Info, 
  Play,
  ArrowRight
} from 'lucide-react';
import api from '../../services/api';

export default function VideoComparisonPage() {
  const [allVideos, setAllVideos] = useState([]);
  const [selectedIdA, setSelectedIdA] = useState('');
  const [selectedIdB, setSelectedIdB] = useState('');
  const [videoA, setVideoA] = useState(null);
  const [videoB, setVideoB] = useState(null);
  const [loading, setLoading] = useState(true);

  // Load video list
  useEffect(() => {
    async function fetchList() {
      try {
        const res = await api.get('/videos?limit=50');
        if (res.data.success && res.data.data.length >= 2) {
          setAllVideos(res.data.data);
          setSelectedIdA(String(res.data.data[0].id));
          setSelectedIdB(String(res.data.data[1].id));
        }
      } catch (e) {
        console.error('Failed to load videos for comparison:', e);
      } finally {
        setLoading(false);
      }
    }
    fetchList();
  }, []);

  // Fetch details for Video A
  useEffect(() => {
    if (!selectedIdA) return;
    api.get(`/videos/${selectedIdA}`).then(res => {
      if (res.data.success) setVideoA(res.data.video);
    }).catch(() => {});
  }, [selectedIdA]);

  // Fetch details for Video B
  useEffect(() => {
    if (!selectedIdB) return;
    api.get(`/videos/${selectedIdB}`).then(res => {
      if (res.data.success) setVideoB(res.data.video);
    }).catch(() => {});
  }, [selectedIdB]);

  const formatDuration = (seconds) => {
    if (!seconds) return '0 mins';
    const mins = Math.floor(seconds / 60);
    return `${mins} mins`;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-purple-500/20 border-t-purple-500 rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Header */}
      <div className="border-b border-surface-border pb-6">
        <div className="flex items-center space-x-2 text-purple-400 text-xs font-bold uppercase tracking-wider mb-1">
          <GitCompare className="w-4 h-4" />
          <span>Decision Tool</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          Side-by-Side Video Comparison
        </h1>
        <p className="text-xs sm:text-sm text-gray-400 mt-1">
          Evaluate two titles side by side using actual database-derived viewership, ratings, completion rates, and popularity.
        </p>
      </div>

      {/* Selector Controls */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6 bg-surface rounded-2xl border border-surface-border">
        
        {/* Video A Select */}
        <div className="space-y-2">
          <label className="block text-xs font-bold uppercase text-purple-400">Select Video A</label>
          <select
            value={selectedIdA}
            onChange={(e) => setSelectedIdA(e.target.value)}
            className="w-full bg-surface-elevated text-sm text-gray-200 p-3 rounded-xl border border-surface-border focus:outline-none focus:border-purple-500"
          >
            {allVideos.map((v) => (
              <option key={v.id} value={v.id}>{v.title} ({v.category_name})</option>
            ))}
          </select>
        </div>

        {/* Video B Select */}
        <div className="space-y-2">
          <label className="block text-xs font-bold uppercase text-indigo-400">Select Video B</label>
          <select
            value={selectedIdB}
            onChange={(e) => setSelectedIdB(e.target.value)}
            className="w-full bg-surface-elevated text-sm text-gray-200 p-3 rounded-xl border border-surface-border focus:outline-none focus:border-purple-500"
          >
            {allVideos.map((v) => (
              <option key={v.id} value={v.id}>{v.title} ({v.category_name})</option>
            ))}
          </select>
        </div>

      </div>

      {/* Comparison Cards & Metrics Table */}
      {videoA && videoB && (
        <div className="space-y-8">
          
          {/* Top Cards Comparison */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            
            {/* Card A */}
            <div className="p-6 bg-surface-elevated rounded-2xl border border-purple-500/30 shadow-xl space-y-4">
              <div className="flex gap-4">
                <img
                  src={videoA.poster_path || videoA.thumbnail_path}
                  alt={videoA.title}
                  className="w-24 h-36 object-cover rounded-xl bg-zinc-800 flex-shrink-0"
                />
                <div className="space-y-2 flex-1 min-w-0">
                  <span className="text-[10px] px-2 py-0.5 rounded bg-purple-600 font-bold uppercase text-white">
                    {videoA.category_name}
                  </span>
                  <h3 className="text-base font-extrabold text-white truncate">{videoA.title}</h3>
                  <p className="text-xs text-gray-400 line-clamp-2">{videoA.synopsis}</p>
                  <div className="flex items-center space-x-2 pt-1">
                    <Link
                      to={`/video/${videoA.id}`}
                      className="px-3 py-1 bg-surface border border-surface-border hover:text-white text-xs font-semibold rounded-lg text-gray-300"
                    >
                      Analysis
                    </Link>
                    <Link
                      to={`/watch/${videoA.id}`}
                      className="px-3 py-1 bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold rounded-lg"
                    >
                      Watch
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            {/* Card B */}
            <div className="p-6 bg-surface-elevated rounded-2xl border border-indigo-500/30 shadow-xl space-y-4">
              <div className="flex gap-4">
                <img
                  src={videoB.poster_path || videoB.thumbnail_path}
                  alt={videoB.title}
                  className="w-24 h-36 object-cover rounded-xl bg-zinc-800 flex-shrink-0"
                />
                <div className="space-y-2 flex-1 min-w-0">
                  <span className="text-[10px] px-2 py-0.5 rounded bg-indigo-600 font-bold uppercase text-white">
                    {videoB.category_name}
                  </span>
                  <h3 className="text-base font-extrabold text-white truncate">{videoB.title}</h3>
                  <p className="text-xs text-gray-400 line-clamp-2">{videoB.synopsis}</p>
                  <div className="flex items-center space-x-2 pt-1">
                    <Link
                      to={`/video/${videoB.id}`}
                      className="px-3 py-1 bg-surface border border-surface-border hover:text-white text-xs font-semibold rounded-lg text-gray-300"
                    >
                      Analysis
                    </Link>
                    <Link
                      to={`/watch/${videoB.id}`}
                      className="px-3 py-1 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg"
                    >
                      Watch
                    </Link>
                  </div>
                </div>
              </div>
            </div>

          </div>

          {/* Metric Rows Table */}
          <div className="p-6 bg-surface rounded-2xl border border-surface-border overflow-hidden">
            <h3 className="text-base font-bold text-white mb-6">Comparative Analytics Matrix</h3>

            <div className="space-y-4">
              
              {/* Row 1: Average Rating */}
              <div className="p-4 bg-surface-elevated rounded-xl border border-surface-border space-y-2">
                <div className="flex items-center justify-between text-xs font-bold uppercase text-gray-400">
                  <span className="text-purple-300">{videoA.stats.avg_rating} / 5.0</span>
                  <span className="text-gray-300 flex items-center space-x-1">
                    <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                    <span>Average Viewer Rating</span>
                  </span>
                  <span className="text-indigo-300">{videoB.stats.avg_rating} / 5.0</span>
                </div>
                <div className="flex h-3 rounded-full overflow-hidden bg-zinc-800">
                  <div 
                    className="bg-purple-600" 
                    style={{ width: `${(videoA.stats.avg_rating / (videoA.stats.avg_rating + videoB.stats.avg_rating || 1)) * 100}%` }}
                  />
                  <div 
                    className="bg-indigo-500" 
                    style={{ width: `${(videoB.stats.avg_rating / (videoA.stats.avg_rating + videoB.stats.avg_rating || 1)) * 100}%` }}
                  />
                </div>
              </div>

              {/* Row 2: Total Views */}
              <div className="p-4 bg-surface-elevated rounded-xl border border-surface-border space-y-2">
                <div className="flex items-center justify-between text-xs font-bold uppercase text-gray-400">
                  <span className="text-purple-300">{videoA.stats.total_views} views</span>
                  <span className="text-gray-300 flex items-center space-x-1">
                    <Eye className="w-3.5 h-3.5 text-purple-400" />
                    <span>Total Streaming Views</span>
                  </span>
                  <span className="text-indigo-300">{videoB.stats.total_views} views</span>
                </div>
                <div className="flex h-3 rounded-full overflow-hidden bg-zinc-800">
                  <div 
                    className="bg-purple-600" 
                    style={{ width: `${(videoA.stats.total_views / ((videoA.stats.total_views + videoB.stats.total_views) || 1)) * 100}%` }}
                  />
                  <div 
                    className="bg-indigo-500" 
                    style={{ width: `${(videoB.stats.total_views / ((videoA.stats.total_views + videoB.stats.total_views) || 1)) * 100}%` }}
                  />
                </div>
              </div>

              {/* Row 3: Completion Rate */}
              <div className="p-4 bg-surface-elevated rounded-xl border border-surface-border space-y-2">
                <div className="flex items-center justify-between text-xs font-bold uppercase text-gray-400">
                  <span className="text-purple-300">{videoA.stats.completion_rate}%</span>
                  <span className="text-gray-300 flex items-center space-x-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Completion Rate (&gt;90% watched)</span>
                  </span>
                  <span className="text-indigo-300">{videoB.stats.completion_rate}%</span>
                </div>
                <div className="flex h-3 rounded-full overflow-hidden bg-zinc-800">
                  <div 
                    className="bg-purple-600" 
                    style={{ width: `${(videoA.stats.completion_rate / ((videoA.stats.completion_rate + videoB.stats.completion_rate) || 1)) * 100}%` }}
                  />
                  <div 
                    className="bg-indigo-500" 
                    style={{ width: `${(videoB.stats.completion_rate / ((videoA.stats.completion_rate + videoB.stats.completion_rate) || 1)) * 100}%` }}
                  />
                </div>
              </div>

              {/* Row 4: Popularity Score */}
              <div className="p-4 bg-surface-elevated rounded-xl border border-surface-border space-y-2">
                <div className="flex items-center justify-between text-xs font-bold uppercase text-gray-400">
                  <span className="text-purple-300">{videoA.stats.popularity_score} / 100</span>
                  <span className="text-gray-300 flex items-center space-x-1">
                    <Flame className="w-3.5 h-3.5 text-rose-400" />
                    <span>Popularity Score</span>
                  </span>
                  <span className="text-indigo-300">{videoB.stats.popularity_score} / 100</span>
                </div>
                <div className="flex h-3 rounded-full overflow-hidden bg-zinc-800">
                  <div 
                    className="bg-purple-600" 
                    style={{ width: `${(videoA.stats.popularity_score / ((videoA.stats.popularity_score + videoB.stats.popularity_score) || 1)) * 100}%` }}
                  />
                  <div 
                    className="bg-indigo-500" 
                    style={{ width: `${(videoB.stats.popularity_score / ((videoA.stats.popularity_score + videoB.stats.popularity_score) || 1)) * 100}%` }}
                  />
                </div>
              </div>

              {/* Row 5: Community Likes */}
              <div className="p-4 bg-surface-elevated rounded-xl border border-surface-border space-y-2">
                <div className="flex items-center justify-between text-xs font-bold uppercase text-gray-400">
                  <span className="text-purple-300">{videoA.stats.likes_count || 0} Likes</span>
                  <span className="text-gray-300 flex items-center space-x-1">
                    <ThumbsUp className="w-3.5 h-3.5 text-blue-400" />
                    <span>Positive Community Votes</span>
                  </span>
                  <span className="text-indigo-300">{videoB.stats.likes_count || 0} Likes</span>
                </div>
                <div className="flex h-3 rounded-full overflow-hidden bg-zinc-800">
                  <div 
                    className="bg-purple-600" 
                    style={{ width: `${(videoA.stats.likes_count / ((videoA.stats.likes_count + videoB.stats.likes_count) || 1)) * 100}%` }}
                  />
                  <div 
                    className="bg-indigo-500" 
                    style={{ width: `${(videoB.stats.likes_count / ((videoA.stats.likes_count + videoB.stats.likes_count) || 1)) * 100}%` }}
                  />
                </div>
              </div>

              {/* Row 6: Duration & Specs */}
              <div className="grid grid-cols-2 gap-4 pt-2">
                <div className="p-3 bg-surface-elevated rounded-xl border border-surface-border text-center space-y-1">
                  <span className="text-[11px] text-gray-400">Duration: <strong className="text-white">{formatDuration(videoA.duration_seconds)}</strong></span>
                  <div className="text-xs text-gray-400">{videoA.resolution} • {videoA.bitrate_kbps} kbps</div>
                </div>
                <div className="p-3 bg-surface-elevated rounded-xl border border-surface-border text-center space-y-1">
                  <span className="text-[11px] text-gray-400">Duration: <strong className="text-white">{formatDuration(videoB.duration_seconds)}</strong></span>
                  <div className="text-xs text-gray-400">{videoB.resolution} • {videoB.bitrate_kbps} kbps</div>
                </div>
              </div>

            </div>
          </div>

        </div>
      )}

    </div>
  );
}
