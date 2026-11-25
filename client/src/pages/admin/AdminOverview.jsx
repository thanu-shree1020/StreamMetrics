import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Film, 
  Users, 
  Eye, 
  Clock, 
  Wifi, 
  Activity, 
  Star, 
  TrendingUp, 
  Calendar, 
  ArrowUpRight, 
  AlertCircle,
  HardDrive,
  BarChart2
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  CartesianGrid 
} from 'recharts';
import api from '../../services/api';

export default function AdminOverview() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('30d');

  useEffect(() => {
    async function fetchDashboard(showLoading = true) {
      if (showLoading) setLoading(true);
      try {
        const res = await api.get(`/admin/dashboard?filter=${filter}`);
        if (res.data.success) {
          setData(res.data.data);
        }
      } catch (err) {
        console.error('Failed to load admin dashboard:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchDashboard();
    const refreshInterval = setInterval(() => fetchDashboard(false), 15000);
    return () => clearInterval(refreshInterval);
  }, [filter]);

  if (loading) {
    return (
      <div className="py-20 flex justify-center">
        <div className="w-10 h-10 border-4 border-purple-500/20 border-t-purple-500 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!data) return null;

  const { kpi, charts } = data;

  return (
    <div className="space-y-8 pb-12">
      
      {/* Top Header & Date Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-surface-border pb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Streaming Operations Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-gray-400 mt-1">
            Real-time telemetry, bandwidth consumption, and content delivery metrics.
          </p>
        </div>

        {/* Date Filter Tabs */}
        <div className="flex items-center space-x-1.5 p-1 bg-surface rounded-xl border border-surface-border w-fit">
          <button
            onClick={() => setFilter('today')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              filter === 'today' ? 'bg-purple-600 text-white' : 'text-gray-400 hover:text-white'
            }`}
          >
            Today
          </button>
          <button
            onClick={() => setFilter('7d')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              filter === '7d' ? 'bg-purple-600 text-white' : 'text-gray-400 hover:text-white'
            }`}
          >
            Last 7 Days
          </button>
          <button
            onClick={() => setFilter('30d')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              filter === '30d' ? 'bg-purple-600 text-white' : 'text-gray-400 hover:text-white'
            }`}
          >
            Last 30 Days
          </button>
          <button
            onClick={() => setFilter('90d')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              filter === '90d' ? 'bg-purple-600 text-white' : 'text-gray-400 hover:text-white'
            }`}
          >
            Last 90 Days
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Card 1: Total Views */}
        <div className="p-5 bg-surface rounded-2xl border border-surface-border space-y-3">
          <div className="flex items-center justify-between text-gray-400">
            <span className="text-xs font-bold uppercase tracking-wider">Total Video Views</span>
            <div className="p-2 rounded-xl bg-purple-600/10 text-purple-400">
              <Eye className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-3xl font-black text-white">{kpi.total_views}</div>
            <p className="text-xs text-gray-400 mt-1">
              <span className="text-emerald-400 font-semibold">{kpi.unique_viewers}</span> unique viewers
            </p>
          </div>
          <div className="pt-2 border-t border-surface-border flex items-center justify-between text-[11px] text-gray-500">
            <span>Avg Session: {kpi.avg_watch_duration_minutes}m</span>
            <span>{kpi.completion_rate}% Completion</span>
          </div>
        </div>

        {/* Card 2: Bandwidth Consumed */}
        <div className="p-5 bg-surface rounded-2xl border border-surface-border space-y-3">
          <div className="flex items-center justify-between text-gray-400">
            <span className="text-xs font-bold uppercase tracking-wider">Bandwidth Delivered</span>
            <div className="p-2 rounded-xl bg-blue-600/10 text-blue-400">
              <Wifi className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-3xl font-black text-white">
              {kpi.bandwidth_mb > 1024 ? `${kpi.bandwidth_gb} GB` : `${kpi.bandwidth_mb} MB`}
            </div>
            <p className="text-xs text-gray-400 mt-1">
              Actual HTTP Range bytes measured
            </p>
          </div>
          <div className="pt-2 border-t border-surface-border flex items-center justify-between text-[11px] text-gray-500">
            <span>HTTP/1.1 206 Partial</span>
            <Link to="/admin/analytics/bandwidth" className="text-purple-400 hover:underline">
              Inspect &rarr;
            </Link>
          </div>
        </div>

        {/* Card 3: Watch Hours */}
        <div className="p-5 bg-surface rounded-2xl border border-surface-border space-y-3">
          <div className="flex items-center justify-between text-gray-400">
            <span className="text-xs font-bold uppercase tracking-wider">Total Watch Hours</span>
            <div className="p-2 rounded-xl bg-cyan-600/10 text-cyan-400">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-3xl font-black text-white">{kpi.total_watch_hours} <span className="text-sm font-normal text-gray-400">hrs</span></div>
            <p className="text-xs text-gray-400 mt-1">
              Playback retention tracking
            </p>
          </div>
          <div className="pt-2 border-t border-surface-border flex items-center justify-between text-[11px] text-gray-500">
            <span>Avg Startup: {kpi.avg_startup_ms}ms</span>
            <span className="text-emerald-400 font-semibold">{kpi.playback_success_rate}% QoS</span>
          </div>
        </div>

        {/* Card 4: Catalog & Users */}
        <div className="p-5 bg-surface rounded-2xl border border-surface-border space-y-3">
          <div className="flex items-center justify-between text-gray-400">
            <span className="text-xs font-bold uppercase tracking-wider">Catalog & Users</span>
            <div className="p-2 rounded-xl bg-indigo-600/10 text-indigo-400">
              <Film className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-3xl font-black text-white">{kpi.total_videos} <span className="text-sm font-normal text-gray-400">Videos</span></div>
            <p className="text-xs text-gray-400 mt-1">
              <span className="text-purple-400 font-semibold">{kpi.published_videos}</span> published • <span className="text-gray-500">{kpi.draft_videos}</span> draft
            </p>
          </div>
          <div className="pt-2 border-t border-surface-border flex items-center justify-between text-[11px] text-gray-500">
            <span>{kpi.total_users} Users ({kpi.active_users} active)</span>
            <span className="text-amber-400 font-bold">★ {kpi.platform_avg_rating}</span>
          </div>
        </div>

      </div>

      {/* Main Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Daily Views & Bandwidth Area Chart */}
        <div className="lg:col-span-8 p-6 bg-surface rounded-2xl border border-surface-border space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white tracking-tight">Viewership Activity & Daily Plays</h3>
              <p className="text-xs text-gray-400">Number of initiated playback sessions over time</p>
            </div>
            <span className="text-xs text-purple-400 bg-purple-500/10 px-2.5 py-1 rounded-lg border border-purple-500/20 font-semibold">
              Live Database Feed
            </span>
          </div>

          <div className="h-64 w-full pt-4">
            {charts.daily_views && charts.daily_views.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={charts.daily_views}>
                  <defs>
                    <linearGradient id="viewGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stop-color="#8b5cf6" stop-opacity={0.6}/>
                      <stop offset="95%" stop-color="#8b5cf6" stop-opacity={0.0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f1f2e" />
                  <XAxis dataKey="date" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#181820', borderColor: '#272732', borderRadius: '8px', fontSize: '12px' }}
                  />
                  <Area type="monotone" dataKey="views" stroke="#8b5cf6" strokeWidth={2.5} fillOpacity={1} fill="url(#viewGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-gray-500">
                No view sessions recorded in this period.
              </div>
            )}
          </div>
        </div>

        {/* Top-Watched Videos Ranking */}
        <div className="lg:col-span-4 p-6 bg-surface rounded-2xl border border-surface-border space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white tracking-tight">Top-Watched Videos</h3>
            <Link to="/admin/content" className="text-xs font-semibold text-purple-400 hover:underline">
              Manage &rarr;
            </Link>
          </div>

          <div className="space-y-3">
            {charts.top_videos && charts.top_videos.map((vid, idx) => (
              <div key={vid.id} className="flex items-center space-x-3 p-2.5 rounded-xl bg-surface-elevated border border-surface-border">
                <span className="w-5 text-center font-bold text-xs text-purple-400">#{idx + 1}</span>
                <img
                  src={vid.poster_path}
                  alt={vid.title}
                  className="w-10 h-14 object-cover rounded bg-zinc-800 flex-shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <h4 className="text-xs font-bold text-white truncate">{vid.title}</h4>
                  <span className="text-[10px] text-gray-400">{vid.category_name}</span>
                  <div className="flex items-center space-x-3 text-[11px] text-gray-300 mt-1 font-semibold">
                    <span>{vid.views} views</span>
                    <span>•</span>
                    <span className="text-purple-400">{vid.watch_hours} hrs</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* Secondary Analytics Row: Category Popularity & Ratings */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Category Popularity BarChart */}
        <div className="lg:col-span-6 p-6 bg-surface rounded-2xl border border-surface-border space-y-4">
          <h3 className="text-base font-bold text-white tracking-tight">Category Viewership Distribution</h3>
          <div className="h-56 w-full pt-2">
            {charts.category_popularity && (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.category_popularity}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f1f2e" />
                  <XAxis dataKey="category" stroke="#64748b" fontSize={10} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <Tooltip contentStyle={{ backgroundColor: '#181820', borderColor: '#272732', borderRadius: '8px', fontSize: '12px' }} />
                  <Bar dataKey="views" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Rating Distribution BarChart */}
        <div className="lg:col-span-6 p-6 bg-surface rounded-2xl border border-surface-border space-y-4">
          <h3 className="text-base font-bold text-white tracking-tight">Platform Rating Distribution</h3>
          <div className="h-56 w-full pt-2">
            {charts.rating_distribution && (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.rating_distribution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f1f2e" />
                  <XAxis dataKey="rating" stroke="#64748b" fontSize={11} tickFormatter={(val) => `★ ${val}`} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <Tooltip contentStyle={{ backgroundColor: '#181820', borderColor: '#272732', borderRadius: '8px', fontSize: '12px' }} />
                  <Bar dataKey="count" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
