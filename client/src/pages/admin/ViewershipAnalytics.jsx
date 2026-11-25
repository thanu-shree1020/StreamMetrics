import React, { useState, useEffect } from 'react';
import { 
  BarChart3, 
  Users, 
  Clock, 
  TrendingUp, 
  CheckCircle2, 
  AlertCircle,
  Activity,
  Flame
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  CartesianGrid 
} from 'recharts';
import api from '../../services/api';

export default function ViewershipAnalytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('30d');

  useEffect(() => {
    async function fetchViewership(showLoading = true) {
      if (showLoading) setLoading(true);
      try {
        const res = await api.get(`/admin/analytics/viewership?filter=${filter}`);
        if (res.data.success) {
          setData(res.data.data);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchViewership();
    const refreshInterval = setInterval(() => fetchViewership(false), 15000);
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

  const { metrics, retention_curve, ranked_videos } = data;

  return (
    <div className="space-y-8 pb-12">
      
      {/* Header & Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-surface-border pb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Viewership & Audience Retention Analytics
          </h1>
          <p className="text-xs sm:text-sm text-gray-400 mt-1">
            Measure session durations, audience retention curves, drop-off timestamps, and trending scores.
          </p>
        </div>

        <div className="flex items-center space-x-1.5 p-1 bg-surface rounded-xl border border-surface-border w-fit">
          {['today', '7d', '30d', '90d'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${
                filter === f ? 'bg-purple-600 text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              {f === 'today' ? 'Today' : `Last ${f.replace('d', ' Days')}`}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="p-4 bg-surface rounded-2xl border border-surface-border space-y-1">
          <span className="text-[11px] font-semibold text-gray-400 uppercase">Total Views</span>
          <div className="text-2xl font-black text-white">{metrics.total_views}</div>
          <p className="text-[10px] text-gray-500">Initiated playback sessions</p>
        </div>

        <div className="p-4 bg-surface rounded-2xl border border-surface-border space-y-1">
          <span className="text-[11px] font-semibold text-gray-400 uppercase">Unique Viewers</span>
          <div className="text-2xl font-black text-purple-400">{metrics.unique_viewers}</div>
          <p className="text-[10px] text-gray-500">Distinct user accounts & guests</p>
        </div>

        <div className="p-4 bg-surface rounded-2xl border border-surface-border space-y-1">
          <span className="text-[11px] font-semibold text-gray-400 uppercase">Total Watch Hours</span>
          <div className="text-2xl font-black text-cyan-400">{metrics.total_watch_hours} hrs</div>
          <p className="text-[10px] text-gray-500">Delivered stream duration</p>
        </div>

        <div className="p-4 bg-surface rounded-2xl border border-surface-border space-y-1">
          <span className="text-[11px] font-semibold text-gray-400 uppercase">Avg Session Duration</span>
          <div className="text-2xl font-black text-amber-400">{metrics.avg_watch_minutes} mins</div>
          <p className="text-[10px] text-gray-500">Time per viewer session</p>
        </div>

        <div className="p-4 bg-surface rounded-2xl border border-surface-border space-y-1 col-span-2 lg:col-span-1">
          <span className="text-[11px] font-semibold text-gray-400 uppercase">Completion Rate</span>
          <div className="text-2xl font-black text-emerald-400">{metrics.completion_rate}%</div>
          <p className="text-[10px] text-gray-500">Sessions reaching &gt;90% duration</p>
        </div>
      </div>

      {/* Drop-off & Viewer Retention Curve */}
      <div className="p-6 bg-surface rounded-2xl border border-surface-border space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-white tracking-tight">
              Aggregated Audience Retention Curve (Drop-off Analysis)
            </h3>
            <p className="text-xs text-gray-400">
              Tracks the exact points in video timeline where viewers commonly abandon or sustain playback.
            </p>
          </div>
          <span className="text-[11px] px-2.5 py-1 rounded bg-purple-500/10 text-purple-300 font-semibold border border-purple-500/20 w-fit">
            Normalized 10% Interval Buckets
          </span>
        </div>

        <div className="h-64 w-full pt-4">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={retention_curve}>
              <defs>
                <linearGradient id="dropGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stop-color="#8b5cf6" stop-opacity={0.6}/>
                  <stop offset="95%" stop-color="#8b5cf6" stop-opacity={0.0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f1f2e" />
              <XAxis dataKey="interval" stroke="#64748b" fontSize={11} />
              <YAxis stroke="#64748b" fontSize={11} domain={[0, 100]} unit="%" />
              <Tooltip 
                contentStyle={{ backgroundColor: '#181820', borderColor: '#272732', borderRadius: '8px', fontSize: '12px' }}
                formatter={(val) => [`${val}%`, 'Retention Rate']}
              />
              <Area type="monotone" dataKey="retention_rate" stroke="#8b5cf6" strokeWidth={2.5} fillOpacity={1} fill="url(#dropGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Ranked Videos & Documented Trending Score Table */}
      <div className="p-6 bg-surface rounded-2xl border border-surface-border space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-white tracking-tight">Content Performance & Trending Scores</h3>
            <p className="text-xs text-gray-400">
              Formula: Trending Score = (Views × 1.5) + (Avg Rating × 12) + (Completed Sessions × 3)
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-surface-border bg-surface-elevated/40 text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                <th className="py-3 px-4">Rank</th>
                <th className="py-3 px-4">Title</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Views</th>
                <th className="py-3 px-4">Watch Hours</th>
                <th className="py-3 px-4">Completion %</th>
                <th className="py-3 px-4 text-right">Trending Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border/60 text-xs">
              {ranked_videos.map((vid, idx) => (
                <tr key={vid.id} className="hover:bg-surface-elevated/40 transition-colors">
                  <td className="py-3 px-4 font-bold text-purple-400">#{idx + 1}</td>
                  <td className="py-3 px-4 font-bold text-white truncate max-w-xs">{vid.title}</td>
                  <td className="py-3 px-4 text-gray-300">{vid.category_name}</td>
                  <td className="py-3 px-4 font-semibold text-white">{vid.total_views}</td>
                  <td className="py-3 px-4 text-cyan-400 font-mono">{vid.total_hours} hrs</td>
                  <td className="py-3 px-4 text-emerald-400 font-bold">{vid.completion_rate}%</td>
                  <td className="py-3 px-4 text-right font-black text-rose-400">
                    <span className="flex items-center justify-end space-x-1">
                      <Flame className="w-3.5 h-3.5 fill-rose-500" />
                      <span>{vid.trending_score}</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
