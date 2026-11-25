import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Clock, Play, CheckCircle2, RotateCcw, AlertCircle } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function WatchHistoryPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // all, in_progress, completed

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }

    async function loadHistory() {
      try {
        const res = await api.get('/user/watch-history');
        if (res.data.success) {
          setHistory(res.data.data);
        }
      } catch (err) {
        console.error('Failed to load watch history:', err);
      } finally {
        setLoading(false);
      }
    }
    loadHistory();
  }, [user, navigate]);

  const filteredHistory = history.filter(item => {
    if (filter === 'in_progress') return item.completion_percentage < 90;
    if (filter === 'completed') return item.is_completed === 1 || item.completion_percentage >= 90;
    return true;
  });

  const formatTime = (timeInSeconds) => {
    if (!timeInSeconds) return '00:00';
    const mins = Math.floor(timeInSeconds / 60);
    const secs = timeInSeconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-surface-border pb-6">
        <div>
          <div className="flex items-center space-x-2 text-purple-400 text-xs font-bold uppercase tracking-wider mb-1">
            <Clock className="w-4 h-4" />
            <span>Playback Sessions</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Watch History
          </h1>
          <p className="text-xs sm:text-sm text-gray-400 mt-1">
            Pick up right where you left off across all your devices.
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center space-x-1.5 p-1 bg-surface rounded-xl border border-surface-border w-fit">
          <button
            onClick={() => setFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              filter === 'all' ? 'bg-purple-600 text-white' : 'text-gray-400 hover:text-white'
            }`}
          >
            All ({history.length})
          </button>
          <button
            onClick={() => setFilter('in_progress')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              filter === 'in_progress' ? 'bg-purple-600 text-white' : 'text-gray-400 hover:text-white'
            }`}
          >
            Continue Watching
          </button>
          <button
            onClick={() => setFilter('completed')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              filter === 'completed' ? 'bg-purple-600 text-white' : 'text-gray-400 hover:text-white'
            }`}
          >
            Completed
          </button>
        </div>
      </div>

      {filteredHistory.length === 0 ? (
        <div className="py-20 text-center space-y-4 bg-surface/40 rounded-2xl border border-surface-border">
          <Clock className="w-12 h-12 text-gray-600 mx-auto" />
          <h3 className="text-base font-bold text-gray-200">No watch history found</h3>
          <p className="text-xs text-gray-500 max-w-sm mx-auto">
            You haven't watched any videos matching this filter yet.
          </p>
          <Link
            to="/explore"
            className="inline-block px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs shadow-md transition-all"
          >
            Start Watching
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {filteredHistory.map((item) => (
            <div
              key={item.history_id}
              className="group relative bg-surface-elevated rounded-2xl overflow-hidden border border-surface-border hover:border-purple-500/50 transition-all shadow-md flex flex-col"
            >
              <div className="relative aspect-[16/10] overflow-hidden bg-zinc-900">
                <img
                  src={item.thumbnail_path || item.poster_path}
                  alt={item.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />

                {/* Progress bar */}
                <div className="absolute bottom-0 inset-x-0 h-1.5 bg-zinc-800">
                  <div
                    className={`h-full ${item.is_completed ? 'bg-emerald-500' : 'bg-purple-500'}`}
                    style={{ width: `${item.completion_percentage}%` }}
                  />
                </div>

                {/* Status Badge */}
                <div className="absolute top-2.5 left-2.5">
                  {item.is_completed ? (
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-600 text-white flex items-center space-x-1 shadow">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Completed</span>
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-600 text-white shadow">
                      {Math.round(item.completion_percentage)}% Watched
                    </span>
                  )}
                </div>

                {/* Play Action Overlay */}
                <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <Link
                    to={`/watch/${item.video_id}?t=${item.last_position_seconds}`}
                    className="p-3 bg-purple-600 rounded-full text-white shadow-xl hover:scale-110 transition-transform"
                  >
                    <Play className="w-6 h-6 fill-white ml-0.5" />
                  </Link>
                </div>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-xs text-purple-400 font-semibold mb-1">
                    <span>{item.category_name}</span>
                    <span className="text-gray-500">{new Date(item.last_watched_at).toLocaleDateString()}</span>
                  </div>
                  <h3 className="text-sm font-bold text-white truncate">{item.title}</h3>
                  <div className="text-xs text-gray-400 mt-1 flex items-center space-x-1">
                    <span>Stopped at:</span>
                    <span className="text-purple-300 font-semibold">{formatTime(item.last_position_seconds)}</span>
                  </div>
                </div>

                <div className="pt-3 mt-3 border-t border-surface-border flex items-center justify-between">
                  <Link
                    to={`/video/${item.video_id}`}
                    className="text-xs font-semibold text-gray-400 hover:text-white"
                  >
                    Analysis
                  </Link>
                  <Link
                    to={`/watch/${item.video_id}?t=${item.last_position_seconds}`}
                    className="text-xs font-bold text-purple-400 hover:text-purple-300 flex items-center space-x-1"
                  >
                    <span>Resume</span>
                    <span>&rarr;</span>
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

    </div>
  );
}
