import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bookmark, Play, Trash2, ArrowLeft } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function WatchlistPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [watchlist, setWatchlist] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }

    async function loadWatchlist() {
      try {
        const res = await api.get('/user/watchlist');
        if (res.data.success) {
          setWatchlist(res.data.data);
        }
      } catch (err) {
        console.error('Failed to load watchlist:', err);
      } finally {
        setLoading(false);
      }
    }
    loadWatchlist();
  }, [user, navigate]);

  const handleRemove = async (videoId) => {
    try {
      await api.delete(`/user/watchlist/${videoId}`);
      setWatchlist(prev => prev.filter(item => item.id !== videoId));
    } catch (err) {
      console.error('Failed to remove from watchlist:', err);
    }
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
      <div className="flex items-center justify-between border-b border-surface-border pb-6">
        <div>
          <div className="flex items-center space-x-2 text-purple-400 text-xs font-bold uppercase tracking-wider mb-1">
            <Bookmark className="w-4 h-4" />
            <span>Saved Titles</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            My Watchlist
          </h1>
          <p className="text-xs sm:text-sm text-gray-400 mt-1">
            {watchlist.length} {watchlist.length === 1 ? 'title' : 'titles'} saved for later viewing.
          </p>
        </div>
      </div>

      {watchlist.length === 0 ? (
        <div className="py-20 text-center space-y-4 bg-surface/40 rounded-2xl border border-surface-border">
          <Bookmark className="w-12 h-12 text-gray-600 mx-auto" />
          <h3 className="text-base font-bold text-gray-200">Your watchlist is empty</h3>
          <p className="text-xs text-gray-500 max-w-sm mx-auto">
            Browse movies and series, and click the bookmark button to save them here.
          </p>
          <Link
            to="/explore"
            className="inline-block px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs shadow-md transition-all"
          >
            Explore Movies & Series
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {watchlist.map((item) => (
            <div 
              key={item.watchlist_id}
              className="group relative bg-surface-elevated rounded-2xl overflow-hidden border border-surface-border hover:border-purple-500/50 transition-all shadow-md flex flex-col"
            >
              <div className="relative aspect-[16/10] overflow-hidden bg-zinc-900">
                <img
                  src={item.thumbnail_path || item.poster_path}
                  alt={item.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                
                {/* Watch Now Button */}
                <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <Link
                    to={`/watch/${item.id}`}
                    className="p-3 bg-purple-600 rounded-full text-white shadow-xl hover:scale-110 transition-transform"
                  >
                    <Play className="w-6 h-6 fill-white ml-0.5" />
                  </Link>
                </div>

                {/* Remove button */}
                <button
                  onClick={() => handleRemove(item.id)}
                  title="Remove from Watchlist"
                  className="absolute top-2.5 right-2.5 p-2 rounded-xl bg-black/70 text-gray-300 hover:text-rose-400 hover:bg-black transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-xs text-purple-400 font-semibold mb-1">
                    <span>{item.category_name}</span>
                    <span className="text-gray-500">{item.release_year}</span>
                  </div>
                  <h3 className="text-sm font-bold text-white truncate">{item.title}</h3>
                  <p className="text-xs text-gray-400 line-clamp-2 mt-1">{item.synopsis}</p>
                </div>

                <div className="pt-3 mt-3 border-t border-surface-border flex items-center justify-between">
                  <Link
                    to={`/video/${item.id}`}
                    className="text-xs font-semibold text-gray-400 hover:text-white"
                  >
                    Analyze Details
                  </Link>
                  <Link
                    to={`/watch/${item.id}`}
                    className="text-xs font-bold text-purple-400 hover:text-purple-300"
                  >
                    Watch &rarr;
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
