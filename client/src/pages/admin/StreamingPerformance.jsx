import React, { useState, useEffect } from 'react';
import { Activity, CheckCircle2, AlertTriangle, Clock, RefreshCw, Zap, Server } from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  CartesianGrid 
} from 'recharts';
import api from '../../services/api';

export default function StreamingPerformance() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('30d');

  useEffect(() => {
    async function fetchPerformance(showLoading = true) {
      if (showLoading) setLoading(true);
      try {
        const res = await api.get(`/admin/analytics/performance?filter=${filter}`);
        if (res.data.success) {
          setData(res.data.data);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchPerformance();
    const refreshInterval = setInterval(() => fetchPerformance(false), 15000);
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

  const { metrics, error_distribution, problem_videos } = data;

  return (
    <div className="space-y-8 pb-12">
      
      {/* Header & Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-surface-border pb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Streaming QoS & Performance Analytics
          </h1>
          <p className="text-xs sm:text-sm text-gray-400 mt-1">
            Analyze video playback startup latencies, re-buffering events, failure rates, and client decoder errors.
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

      {/* QoS KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Playback Success Rate */}
        <div className="p-5 bg-surface rounded-2xl border border-emerald-500/30 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-emerald-400 uppercase">
            <span>Playback Success Rate</span>
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <div className="text-3xl font-black text-white">{metrics.playback_success_rate}%</div>
          <p className="text-[10px] text-gray-400">
            {metrics.successful_sessions} successful of {metrics.total_sessions} attempts
          </p>
        </div>

        {/* Avg Startup Latency */}
        <div className="p-5 bg-surface rounded-2xl border border-surface-border space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-purple-400 uppercase">
            <span>Average Startup Latency</span>
            <Zap className="w-4 h-4" />
          </div>
          <div className="text-3xl font-black text-white">{metrics.avg_startup_time_ms} <span className="text-xs font-normal text-gray-400">ms</span></div>
          <p className="text-[10px] text-gray-500">
            Time to first frame rendering
          </p>
        </div>

        {/* Buffering Events */}
        <div className="p-5 bg-surface rounded-2xl border border-surface-border space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-amber-400 uppercase">
            <span>Buffering Events</span>
            <RefreshCw className="w-4 h-4" />
          </div>
          <div className="text-3xl font-black text-white">{metrics.total_buffering_events}</div>
          <p className="text-[10px] text-gray-500">
            Avg stall duration: {metrics.avg_buffering_duration_sec}s
          </p>
        </div>

        {/* Total Playback Errors */}
        <div className="p-5 bg-surface rounded-2xl border border-rose-500/30 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-rose-400 uppercase">
            <span>Playback Failures</span>
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div className="text-3xl font-black text-white">{metrics.total_errors}</div>
          <p className="text-[10px] text-gray-400">
            Failure rate: {metrics.playback_failure_rate}%
          </p>
        </div>

      </div>

      {/* Error Breakdown & Buffer issues */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Error distribution bar chart */}
        <div className="lg:col-span-6 p-6 bg-surface rounded-2xl border border-surface-border space-y-4">
          <h3 className="text-base font-bold text-white tracking-tight">Decoder & Network Error Distribution</h3>
          <div className="h-56 w-full pt-2">
            {error_distribution && error_distribution.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={error_distribution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f1f2e" />
                  <XAxis dataKey="error_type" stroke="#64748b" fontSize={10} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <Tooltip contentStyle={{ backgroundColor: '#181820', borderColor: '#272732', borderRadius: '8px', fontSize: '12px' }} />
                  <Bar dataKey="count" name="Error Count" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-xs text-emerald-400 space-y-1">
                <CheckCircle2 className="w-8 h-8" />
                <span>Zero playback errors recorded. 100% QoS stability.</span>
              </div>
            )}
          </div>
        </div>

        {/* Videos with playback issues */}
        <div className="lg:col-span-6 p-6 bg-surface rounded-2xl border border-surface-border space-y-4">
          <h3 className="text-base font-bold text-white tracking-tight">Titles with High Stalls or Errors</h3>
          
          {problem_videos && problem_videos.length > 0 ? (
            <div className="space-y-3">
              {problem_videos.map((vid) => (
                <div key={vid.id} className="p-3 bg-surface-elevated rounded-xl border border-surface-border flex items-center justify-between text-xs">
                  <div className="truncate max-w-xs font-bold text-white">{vid.title}</div>
                  <div className="flex items-center space-x-3 text-gray-400">
                    <span className="text-amber-400 font-semibold">{vid.buffering_count} stalls</span>
                    <span className="text-rose-400 font-semibold">{vid.errors} errors</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="h-44 flex flex-col items-center justify-center text-xs text-gray-500 space-y-2">
              <Server className="w-8 h-8 text-gray-600" />
              <span>No streaming abnormalities detected. All video bitrates delivered seamlessly.</span>
            </div>
          )}
        </div>

      </div>

    </div>
  );
}
