import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Info, Eye, Clock, Star, Share2 } from 'lucide-react';
import api from '../../services/api';
import VideoPlayer from '../../components/player/VideoPlayer';

export default function WatchPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialTime = parseInt(searchParams.get('t') || '0', 10);

  const [video, setVideo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function fetchVideo() {
      setLoading(true);
      try {
        const res = await api.get(`/videos/${id}`);
        if (res.data.success) {
          setVideo(res.data.video);
        } else {
          setError(res.data.message || 'Video not found.');
        }
      } catch (err) {
        setError('Failed to load video stream.');
      } finally {
        setLoading(false);
      }
    }
    fetchVideo();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <div className="flex flex-col items-center space-y-4">
          <div className="w-12 h-12 border-4 border-purple-500/20 border-t-purple-500 rounded-full animate-spin"></div>
          <span className="text-sm font-medium text-gray-400">Loading OTT video stream...</span>
        </div>
      </div>
    );
  }

  if (error || !video) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black text-center p-4">
        <div className="max-w-md space-y-4">
          <h2 className="text-xl font-bold text-white">Playback Error</h2>
          <p className="text-sm text-gray-400">{error || 'Unable to stream video.'}</p>
          <Link to="/" className="inline-block px-4 py-2 bg-purple-600 rounded-lg text-xs font-semibold text-white">
            Return to Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white space-y-6 pb-16">
      
      {/* Top Floating Back Bar */}
      <div className="max-w-7xl mx-auto px-4 pt-4 flex items-center justify-between">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center space-x-2 text-xs font-medium text-gray-400 hover:text-white px-3 py-1.5 rounded-lg bg-surface hover:bg-surface-elevated transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        <Link
          to={`/video/${video.id}`}
          className="flex items-center space-x-1.5 text-xs font-medium text-purple-400 hover:text-purple-300 px-3 py-1.5 rounded-lg bg-purple-950/40 border border-purple-800/40 transition-colors"
        >
          <Info className="w-4 h-4" />
          <span>View Content Analysis</span>
        </Link>
      </div>

      {/* Main Video Streaming Player */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <VideoPlayer
          videoId={video.id}
          videoTitle={video.title}
          initialPosition={initialTime || (video.user_state ? video.user_state.last_position_seconds : 0)}
          durationSeconds={video.duration_seconds}
          isPreview={false}
          autoPlay={true}
        />
      </div>

      {/* Video Details & Meta */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded text-[10px] font-bold uppercase bg-purple-600 text-white">
                {video.category_name}
              </span>
              <span className="text-xs text-gray-400">
                {video.release_year} • {video.resolution} • {video.age_suitability}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-white">{video.title}</h1>

            <p className="text-sm text-gray-300 leading-relaxed">
              {video.synopsis || video.description}
            </p>

            <div className="flex items-center space-x-6 text-xs text-gray-400 pt-2 border-t border-surface-border">
              <div className="flex items-center space-x-1.5">
                <Eye className="w-4 h-4 text-purple-400" />
                <span>{video.stats?.total_views || 0} views</span>
              </div>
              <div className="flex items-center space-x-1.5">
                <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                <span>{video.stats?.avg_rating || '5.0'} / 5.0</span>
              </div>
              <div className="flex items-center space-x-1.5">
                <Clock className="w-4 h-4 text-gray-400" />
                <span>{Math.round((video.duration_seconds || 0) / 60)} mins</span>
              </div>
            </div>
          </div>

          {/* Up Next / Recommendations column */}
          <div className="lg:col-span-4 space-y-3">
            <h3 className="text-sm font-bold text-gray-300 uppercase tracking-wider">Up Next</h3>
            <div className="space-y-2">
              {video.recommended && video.recommended.slice(0, 4).map((rec) => (
                <div
                  key={rec.id}
                  onClick={() => navigate(`/watch/${rec.id}`)}
                  className="flex items-center space-x-3 p-2 rounded-xl bg-surface hover:bg-surface-elevated border border-surface-border cursor-pointer transition-colors"
                >
                  <img
                    src={rec.thumbnail_path || rec.poster_path}
                    alt={rec.title}
                    className="w-20 aspect-video object-cover rounded-lg bg-zinc-800"
                  />
                  <div className="flex-1 min-w-0">
                    <h4 className="text-xs font-bold text-white truncate">{rec.title}</h4>
                    <span className="text-[10px] text-gray-400">{rec.category_name}</span>
                    <div className="text-[10px] text-amber-400 font-semibold flex items-center mt-0.5">
                      ★ {rec.avg_rating}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>

    </div>
  );
}
