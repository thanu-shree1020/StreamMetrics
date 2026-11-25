import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Play, Star, Clock, Eye, Info, Bookmark, Check } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

export default function VideoCard({ video, onPreviewClick, inWatchlist, onWatchlistToggle }) {
  const navigate = useNavigate();
  const { user } = useAuth();

  const formatDuration = (seconds) => {
    if (!seconds) return '0m';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    if (mins >= 60) {
      const hrs = Math.floor(mins / 60);
      const remMins = mins % 60;
      return `${hrs}h ${remMins}m`;
    }
    return `${mins}m ${secs > 0 ? secs + 's' : ''}`;
  };

  const handleWatchlistClick = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      navigate('/login');
      return;
    }
    if (onWatchlistToggle) {
      onWatchlistToggle(video.id);
    } else {
      try {
        if (inWatchlist) {
          await api.delete(`/user/watchlist/${video.id}`);
        } else {
          await api.post(`/user/watchlist/${video.id}`);
        }
      } catch (err) {
        console.error('Watchlist toggle error:', err);
      }
    }
  };

  return (
    <div className="group relative bg-surface-elevated rounded-2xl overflow-hidden border border-surface-border hover:border-purple-500/50 transition-all duration-300 hover:shadow-2xl hover:shadow-purple-950/20 flex flex-col">
      
      {/* Poster Image Container */}
      <div className="relative aspect-[16/10] overflow-hidden bg-zinc-900 cursor-pointer" onClick={() => navigate(`/video/${video.id}`)}>
        <img
          src={video.thumbnail_path || video.poster_path || '/placeholder.png'}
          alt={video.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
        />

        {/* Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent opacity-80 group-hover:opacity-60 transition-opacity" />

        {/* Top Badges */}
        <div className="absolute top-2.5 left-2.5 flex items-center space-x-1.5">
          {video.resolution && (
            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-purple-600/90 text-white uppercase tracking-wider backdrop-blur-md">
              {video.resolution}
            </span>
          )}
          {video.is_featured === 1 && (
            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-500/90 text-black uppercase tracking-wider backdrop-blur-md">
              Featured
            </span>
          )}
        </div>

        {/* Watchlist Quick Toggle Button */}
        <button
          onClick={handleWatchlistClick}
          title={inWatchlist ? "Remove from Watchlist" : "Save to Watchlist"}
          className={`absolute top-2.5 right-2.5 p-2 rounded-xl backdrop-blur-md transition-all ${
            inWatchlist 
              ? 'bg-purple-600 text-white' 
              : 'bg-black/60 text-gray-300 hover:text-white hover:bg-black/90 opacity-0 group-hover:opacity-100'
          }`}
        >
          {inWatchlist ? <Check className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
        </button>

        {/* Hover Quick Action Buttons */}
        <div className="absolute inset-0 flex items-center justify-center space-x-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-black/40 backdrop-blur-xs">
          <Link
            to={`/video/${video.id}`}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-full bg-white text-black font-semibold text-xs shadow-lg hover:scale-105 transition-transform"
          >
            <Info className="w-3.5 h-3.5 text-purple-600" />
            <span>Analyze</span>
          </Link>
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (onPreviewClick) onPreviewClick(video);
              else navigate(`/video/${video.id}?preview=true`);
            }}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-full bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs shadow-lg hover:scale-105 transition-transform"
          >
            <Play className="w-3.5 h-3.5 fill-white" />
            <span>Preview</span>
          </button>
        </div>

        {/* Bottom Poster Bar */}
        <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between text-[11px] text-gray-300 font-medium">
          <span className="bg-black/60 px-2 py-0.5 rounded backdrop-blur-md flex items-center space-x-1">
            <Clock className="w-3 h-3 text-gray-400" />
            <span>{formatDuration(video.duration_seconds)}</span>
          </span>
          <span className="bg-black/60 px-2 py-0.5 rounded backdrop-blur-md flex items-center space-x-1">
            <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
            <span className="font-bold text-white">{video.avg_rating || '5.0'}</span>
          </span>
        </div>
      </div>

      {/* Card Content Information */}
      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between text-xs text-purple-400 font-semibold mb-1">
            <span>{video.category_name || 'Entertainment'}</span>
            <span className="text-gray-500 font-normal">{video.release_year}</span>
          </div>

          <h3 
            onClick={() => navigate(`/video/${video.id}`)}
            className="text-sm font-bold text-white group-hover:text-purple-300 transition-colors line-clamp-1 cursor-pointer"
            title={video.title}
          >
            {video.title}
          </h3>

          <p className="text-xs text-gray-400 line-clamp-2 mt-1 leading-relaxed">
            {video.synopsis || video.description || 'Watch high definition content on StreamMetrics.'}
          </p>
        </div>

        {/* Footer Meta Row */}
        <div className="pt-3 mt-3 border-t border-surface-border/60 flex items-center justify-between text-xs text-gray-500">
          <div className="flex items-center space-x-1">
            <Eye className="w-3.5 h-3.5 text-gray-400" />
            <span>{video.total_views || 0} views</span>
          </div>
          <Link
            to={`/video/${video.id}`}
            className="text-purple-400 hover:text-purple-300 font-medium flex items-center space-x-1"
          >
            <span>Details</span>
            <span>&rarr;</span>
          </Link>
        </div>
      </div>

    </div>
  );
}
