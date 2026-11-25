import React, { useState, useEffect } from 'react';
import { Wifi, HardDrive, Server, Activity, ArrowUpRight, BarChart2, Layers } from 'lucide-react';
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

export default function BandwidthAnalytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('30d');

  useEffect(() => {
    async function fetchBandwidth(showLoading = true) {
      if (showLoading) setLoading(true);
      try {
        const res = await api.get(`/admin/analytics/bandwidth?filter=${filter}`);
        if (res.data.success) {
          setData(res.data.data);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchBandwidth();
    const refreshInterval = setInterval(() => fetchBandwidth(false), 15000);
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

  const { summary, daily_trend, by_video, by_quality } = data;

  return (
    <div className="space-y-8 pb-12">
      
      {/* Header & Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-surface-border pb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Bandwidth & Content Delivery Analytics
          </h1>
          <p className="text-xs sm:text-sm text-gray-400 mt-1">
            Real-time HTTP 206 Partial Content metrics, actual transferred bytes vs bitrate estimates.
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

      {/* KPI Cards: Measured vs Estimated */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Measured Actual MB/GB */}
        <div className="p-5 bg-surface rounded-2xl border border-purple-500/40 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-purple-400 uppercase">
            <span>Actual Measured Bandwidth</span>
            <Wifi className="w-4 h-4" />
          </div>
          <div className="text-3xl font-black text-white">
            {summary.measured_mb > 1024 ? `${summary.measured_gb} GB` : `${summary.measured_mb} MB`}
          </div>
          <p className="text-[10px] text-gray-400">
            Measured from video stream bytes read by the backend
          </p>
        </div>

        {/* Estimated Bandwidth */}
        <div className="p-5 bg-surface rounded-2xl border border-surface-border space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-gray-400 uppercase">
            <span>Theoretical Bitrate Estimate</span>
            <HardDrive className="w-4 h-4" />
          </div>
          <div className="text-3xl font-black text-gray-300">
            {summary.estimated_mb > 1024 ? `${summary.estimated_gb} GB` : `${summary.estimated_mb} MB`}
          </div>
          <p className="text-[10px] text-gray-500">
            Formula: duration × bitrate_kbps × 125
          </p>
        </div>

        {/* Sessions Count */}
        <div className="p-5 bg-surface rounded-2xl border border-surface-border space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-gray-400 uppercase">
            <span>Streaming Sessions</span>
            <Activity className="w-4 h-4" />
          </div>
          <div className="text-3xl font-black text-white">{summary.sessions_count}</div>
          <p className="text-[10px] text-gray-500">
            Active and completed sessions in period
          </p>
        </div>

        {/* Avg per session */}
        <div className="p-5 bg-surface rounded-2xl border border-surface-border space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-gray-400 uppercase">
            <span>Avg Bandwidth / Session</span>
            <Server className="w-4 h-4" />
          </div>
          <div className="text-3xl font-black text-cyan-400">{summary.avg_bandwidth_per_session_mb} <span className="text-xs">MB</span></div>
          <p className="text-[10px] text-gray-500">
            Data payload delivered per viewer connection
          </p>
        </div>

      </div>

      {/* Daily Bandwidth Trend Chart */}
      <div className="p-6 bg-surface rounded-2xl border border-surface-border space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-white tracking-tight">Daily Bandwidth Consumption Trend (MB)</h3>
            <p className="text-xs text-gray-400">Comparing actual measured bytes against theoretical bitrate estimations</p>
          </div>
        </div>

        <div className="h-64 w-full pt-4">
          {daily_trend && daily_trend.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={daily_trend}>
                <defs>
                  <linearGradient id="bandGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stop-color="#3b82f6" stop-opacity={0.6}/>
                    <stop offset="95%" stop-color="#3b82f6" stop-opacity={0.0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f1f2e" />
                <XAxis dataKey="date" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} unit="MB" />
                <Tooltip contentStyle={{ backgroundColor: '#181820', borderColor: '#272732', borderRadius: '8px', fontSize: '12px' }} />
                <Area type="monotone" dataKey="actual_mb" name="Actual Delivered MB" stroke="#3b82f6" strokeWidth={2.5} fillOpacity={1} fill="url(#bandGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-xs text-gray-500">
              No bandwidth data recorded in this period.
            </div>
          )}
        </div>
      </div>

      {/* Bandwidth by Quality & Per Video Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Bandwidth per video table */}
        <div className="lg:col-span-8 p-6 bg-surface rounded-2xl border border-surface-border space-y-4">
          <h3 className="text-base font-bold text-white tracking-tight">Most Bandwidth-Consuming Content</h3>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-surface-border bg-surface-elevated/40 text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                  <th className="py-3 px-4">Title</th>
                  <th className="py-3 px-4">Resolution</th>
                  <th className="py-3 px-4">Bitrate</th>
                  <th className="py-3 px-4">Sessions</th>
                  <th className="py-3 px-4 text-right">Transferred MB</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border/60 text-xs">
                {by_video.map((v) => (
                  <tr key={v.id} className="hover:bg-surface-elevated/40 transition-colors">
                    <td className="py-3 px-4 font-bold text-white truncate max-w-xs">{v.title}</td>
                    <td className="py-3 px-4 text-gray-300">{v.resolution || '1080p'}</td>
                    <td className="py-3 px-4 font-mono text-purple-400">{v.bitrate_kbps} kbps</td>
                    <td className="py-3 px-4 font-semibold text-white">{v.sessions}</td>
                    <td className="py-3 px-4 text-right font-mono text-blue-400 font-bold">
                      {v.transferred_mb} MB
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Bandwidth by Quality BarChart */}
        <div className="lg:col-span-4 p-6 bg-surface rounded-2xl border border-surface-border space-y-4">
          <h3 className="text-base font-bold text-white tracking-tight">Quality Profile Breakdown</h3>
          <div className="h-64 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={by_quality}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f1f2e" />
                <XAxis dataKey="quality" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} />
                <Tooltip contentStyle={{ backgroundColor: '#181820', borderColor: '#272732', borderRadius: '8px', fontSize: '12px' }} />
                <Bar dataKey="total_mb" name="Total MB" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

    </div>
  );
}
