import React, { useState, useEffect } from 'react';
import { Bell, Send, CheckCircle2, AlertCircle, Info, ShieldAlert } from 'lucide-react';
import api from '../../services/api';

export default function AdminNotifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [type, setType] = useState('info');
  const [sending, setSending] = useState(false);
  const [successMsg, setSuccessMsg] = useState(null);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/notifications');
      if (res.data.success) {
        setNotifications(res.data.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const handleBroadcast = async (e) => {
    e.preventDefault();
    if (!title || !message) return;
    setSending(true);
    setSuccessMsg(null);
    try {
      const res = await api.post('/admin/notifications', { title, message, type });
      if (res.data.success) {
        setSuccessMsg('Platform notification broadcasted to all users!');
        setTitle('');
        setMessage('');
        fetchNotifications();
      }
    } catch (e) {
      alert('Failed to send notification.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-8 pb-12">
      
      {/* Header */}
      <div className="border-b border-surface-border pb-6">
        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
          System Broadcasts & Notifications
        </h1>
        <p className="text-xs sm:text-sm text-gray-400 mt-1">
          Broadcast announcements, maintenance advisories, and content launch alerts.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Broadcast Form */}
        <div className="lg:col-span-5 p-6 bg-surface rounded-2xl border border-surface-border space-y-4">
          <h3 className="text-base font-bold text-white">Create Broadcast Announcement</h3>

          {successMsg && (
            <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-800 text-emerald-300 text-xs">
              {successMsg}
            </div>
          )}

          <form onSubmit={handleBroadcast} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Announcement Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Scheduled Network Upgrade"
                className="w-full bg-surface-elevated text-xs text-white p-2.5 rounded-xl border border-surface-border focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Alert Severity / Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full bg-surface-elevated text-xs text-white p-2.5 rounded-xl border border-surface-border focus:outline-none focus:border-purple-500"
              >
                <option value="info">General Information</option>
                <option value="content">New Content Release</option>
                <option value="alert">System Alert</option>
                <option value="system">Maintenance Broadcast</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Message Body</label>
              <textarea
                rows={3}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Detailed broadcast text displayed in viewer dashboard..."
                className="w-full bg-surface-elevated text-xs text-white p-2.5 rounded-xl border border-surface-border focus:outline-none focus:border-purple-500"
              />
            </div>

            <button
              type="submit"
              disabled={sending}
              className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-md transition-all disabled:opacity-50 flex items-center justify-center space-x-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{sending ? 'Broadcasting...' : 'Broadcast Notification'}</span>
            </button>
          </form>
        </div>

        {/* Existing Notifications Feed */}
        <div className="lg:col-span-7 space-y-4">
          <h3 className="text-base font-bold text-white">Broadcast History</h3>

          {loading ? (
            <div className="py-20 flex justify-center">
              <div className="w-8 h-8 border-4 border-purple-500/20 border-t-purple-500 rounded-full animate-spin"></div>
            </div>
          ) : notifications.length === 0 ? (
            <div className="p-8 text-center text-xs text-gray-500 bg-surface rounded-2xl border border-surface-border">
              No previous broadcasts on record.
            </div>
          ) : (
            <div className="space-y-3">
              {notifications.map((n) => (
                <div key={n.id} className="p-4 bg-surface rounded-xl border border-surface-border space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                        n.type === 'alert' ? 'bg-rose-950 text-rose-300' :
                        n.type === 'content' ? 'bg-purple-950 text-purple-300' :
                        'bg-zinc-800 text-gray-300'
                      }`}>
                        {n.type}
                      </span>
                      <h4 className="text-xs font-bold text-white">{n.title}</h4>
                    </div>
                    <span className="text-[10px] text-gray-500">{new Date(n.created_at).toLocaleDateString()}</span>
                  </div>
                  <p className="text-xs text-gray-400 leading-relaxed pl-1">{n.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

    </div>
  );
}
