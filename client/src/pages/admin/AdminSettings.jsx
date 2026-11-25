import React, { useState, useEffect } from 'react';
import { Settings, Save, CheckCircle2, ShieldCheck, Database, HardDrive } from 'lucide-react';
import api from '../../services/api';

export default function AdminSettings() {
  const [settings, setSettings] = useState({
    platform_name: 'StreamMetrics',
    platform_description: 'OTT Platform Content Delivery, Bandwidth & Viewership Analytics System',
    default_resolution: '1080p',
    max_upload_size_mb: '500',
    auto_publish: 'false',
    maintenance_mode: 'false',
    analytics_retention_days: '90'
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    async function loadSettings() {
      try {
        const res = await api.get('/admin/settings');
        if (res.data.success && Object.keys(res.data.data).length > 0) {
          setSettings(prev => ({ ...prev, ...res.data.data }));
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    loadSettings();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const res = await api.put('/admin/settings', settings);
      if (res.data.success) {
        setMessage({ type: 'success', text: 'System settings updated successfully.' });
      }
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to save settings.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-8 pb-12">
      
      {/* Header */}
      <div className="border-b border-surface-border pb-6">
        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
          System & Delivery Settings
        </h1>
        <p className="text-xs sm:text-sm text-gray-400 mt-1">
          Configure core streaming limits, default resolution profiles, and platform branding.
        </p>
      </div>

      {message && (
        <div className={`p-4 rounded-xl text-xs font-semibold ${
          message.type === 'success' ? 'bg-emerald-950/60 border border-emerald-800 text-emerald-300' : 'bg-rose-950/60 border border-rose-800 text-rose-300'
        }`}>
          {message.text}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        
        {/* Platform Identity */}
        <div className="p-6 bg-surface rounded-2xl border border-surface-border space-y-4">
          <h3 className="text-base font-bold text-white">Platform Identity</h3>
          
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Platform Brand Name</label>
              <input
                type="text"
                value={settings.platform_name}
                onChange={(e) => setSettings({ ...settings, platform_name: e.target.value })}
                className="w-full bg-surface-elevated text-xs text-white p-2.5 rounded-xl border border-surface-border focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Platform Description</label>
              <textarea
                rows={2}
                value={settings.platform_description}
                onChange={(e) => setSettings({ ...settings, platform_description: e.target.value })}
                className="w-full bg-surface-elevated text-xs text-white p-2.5 rounded-xl border border-surface-border focus:outline-none focus:border-purple-500"
              />
            </div>
          </div>
        </div>

        {/* Content Delivery Settings */}
        <div className="p-6 bg-surface rounded-2xl border border-surface-border space-y-4">
          <h3 className="text-base font-bold text-white">Streaming & Ingestion Limits</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Default Stream Resolution</label>
              <select
                value={settings.default_resolution}
                onChange={(e) => setSettings({ ...settings, default_resolution: e.target.value })}
                className="w-full bg-surface-elevated text-xs text-white p-2.5 rounded-xl border border-surface-border"
              >
                <option value="1080p">1080p Full HD</option>
                <option value="4K UHD">4K UHD</option>
                <option value="720p">720p HD</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Max Upload File Size (MB)</label>
              <input
                type="number"
                value={settings.max_upload_size_mb}
                onChange={(e) => setSettings({ ...settings, max_upload_size_mb: e.target.value })}
                className="w-full bg-surface-elevated text-xs text-white p-2.5 rounded-xl border border-surface-border"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-400 mb-1">Telemetry Data Retention</label>
              <select
                value={settings.analytics_retention_days}
                onChange={(e) => setSettings({ ...settings, analytics_retention_days: e.target.value })}
                className="w-full bg-surface-elevated text-xs text-white p-2.5 rounded-xl border border-surface-border"
              >
                <option value="30">30 Days</option>
                <option value="90">90 Days</option>
                <option value="365">1 Year</option>
              </select>
            </div>

            <div className="flex items-center space-x-2 pt-6">
              <input
                type="checkbox"
                id="maintenance"
                checked={settings.maintenance_mode === 'true'}
                onChange={(e) => setSettings({ ...settings, maintenance_mode: e.target.checked ? 'true' : 'false' })}
                className="w-4 h-4 rounded text-purple-600 bg-surface border-surface-border"
              />
              <label htmlFor="maintenance" className="text-xs font-semibold text-gray-300 cursor-pointer">
                Enable Maintenance Mode
              </label>
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="flex items-center space-x-2 px-6 py-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-lg shadow-purple-900/30 transition-all disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Saving...' : 'Save System Settings'}</span>
        </button>

      </form>

    </div>
  );
}
