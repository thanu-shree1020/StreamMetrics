import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Play, Lock, Mail, AlertCircle, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please fill in both email and password.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await login(email, password);
      if (res.success) {
        if (res.user.role === 'admin') {
          navigate('/admin/dashboard');
        } else {
          navigate('/');
        }
      } else {
        setError(res.message || 'Login failed. Invalid credentials.');
      }
    } catch (err) {
      setError('An error occurred during login. Please check connection.');
    } finally {
      setLoading(false);
    }
  };

  const autofill = (demoEmail, demoPassword) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError(null);
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-surface-elevated border border-surface-border rounded-3xl p-8 shadow-2xl relative overflow-hidden">
        
        {/* Glow accent */}
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-purple-600/20 rounded-full blur-3xl pointer-events-none" />

        <div className="text-center space-y-2 mb-8">
          <Link to="/" className="inline-flex items-center space-x-2 group mb-2">
            <img src="/assets/streammetrics-logo.png" alt="StreamMetrics logo, Streaming Intelligence" className="w-36 h-[86px] object-contain" />
          </Link>
          <h2 className="text-2xl font-black text-white tracking-tight">Sign in to StreamMetrics</h2>
          <p className="text-xs text-gray-400">Enter your credentials or choose a preloaded demo profile.</p>
        </div>

        {error && (
          <div className="p-3 mb-4 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-300 text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-1">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
                className="w-full bg-surface text-sm text-gray-200 placeholder-gray-500 pl-9 pr-4 py-2.5 rounded-xl border border-surface-border focus:outline-none focus:border-purple-500 transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-400 mb-1">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-surface text-sm text-gray-200 placeholder-gray-500 pl-9 pr-4 py-2.5 rounded-xl border border-surface-border focus:outline-none focus:border-purple-500 transition-colors"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-sm shadow-lg shadow-purple-900/30 transition-all hover:shadow-purple-900/50 disabled:opacity-50"
          >
            {loading ? 'Authenticating...' : 'Sign In'}
          </button>
        </form>

        {/* Quick Demo Credentials Autofill */}
        <div className="mt-6 pt-6 border-t border-surface-border space-y-3">
          <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block text-center">
            One-Click Demo Profiles
          </span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => autofill('admin@streammetrics.com', 'Admin@1234')}
              className="p-2.5 rounded-xl bg-purple-950/40 border border-purple-800/40 hover:bg-purple-900/40 text-left transition-colors"
            >
              <div className="flex items-center space-x-1.5 text-xs font-bold text-purple-300">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Admin User</span>
              </div>
              <span className="text-[10px] text-gray-400 block mt-0.5">Admin@1234</span>
            </button>

            <button
              type="button"
              onClick={() => autofill('viewer@streammetrics.com', 'Viewer@1234')}
              className="p-2.5 rounded-xl bg-surface border border-surface-border hover:bg-surface-highlight text-left transition-colors"
            >
              <div className="flex items-center space-x-1.5 text-xs font-bold text-gray-200">
                <User className="w-3.5 h-3.5 text-indigo-400" />
                <span>Standard Viewer</span>
              </div>
              <span className="text-[10px] text-gray-400 block mt-0.5">Viewer@1234</span>
            </button>
          </div>
        </div>

        <div className="mt-6 text-center text-xs text-gray-400">
          Don't have an account?{' '}
          <Link to="/register" className="text-purple-400 hover:text-purple-300 font-semibold">
            Create account
          </Link>
        </div>

      </div>
    </div>
  );
}
