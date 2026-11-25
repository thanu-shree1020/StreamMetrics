import React from 'react';
import { Link } from 'react-router-dom';
import { Play, Activity, Server, Database, ShieldCheck } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-[#070709] border-t border-surface-border text-gray-400 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          
          {/* Brand Info */}
          <div className="space-y-4 md:col-span-1">
            <Link to="/" className="flex items-center space-x-2">
              <img src="/assets/streammetrics-logo.png" alt="StreamMetrics logo, Streaming Intelligence" className="w-36 h-[86px] object-contain" />
            </Link>
            <p className="text-xs text-gray-400 leading-relaxed">
              Full-Stack OTT Content Delivery, Bandwidth & Viewership Analytics System. Engineered with React, Express, and MySQL.
            </p>
            <div className="flex items-center space-x-2 text-xs text-emerald-400 bg-emerald-950/40 border border-emerald-800/40 px-2.5 py-1 rounded-md w-fit">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span>Streaming Engine Online</span>
            </div>
          </div>

          {/* Navigation */}
          <div>
            <h4 className="text-xs font-bold text-gray-200 uppercase tracking-wider mb-4">Platform</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/" className="hover:text-purple-400 transition-colors">Home Showcase</Link></li>
              <li><Link to="/explore" className="hover:text-purple-400 transition-colors">Explore All Titles</Link></li>
              <li><Link to="/categories" className="hover:text-purple-400 transition-colors">Genre Categories</Link></li>
              <li><Link to="/compare" className="hover:text-purple-400 transition-colors">Compare Videos</Link></li>
            </ul>
          </div>

          {/* User Features */}
          <div>
            <h4 className="text-xs font-bold text-gray-200 uppercase tracking-wider mb-4">Viewer Studio</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/watchlist" className="hover:text-purple-400 transition-colors">My Watchlist</Link></li>
              <li><Link to="/history" className="hover:text-purple-400 transition-colors">Continue Watching</Link></li>
              <li><Link to="/login" className="hover:text-purple-400 transition-colors">Sign In</Link></li>
              <li><Link to="/admin/dashboard" className="hover:text-purple-400 transition-colors">Admin Dashboard</Link></li>
            </ul>
          </div>

          {/* Architecture Highlights */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-gray-200 uppercase tracking-wider mb-2">Engine Architecture</h4>
            <div className="p-3 bg-surface rounded-xl border border-surface-border text-xs space-y-2">
              <div className="flex items-center space-x-2 text-gray-300">
                <Server className="w-3.5 h-3.5 text-blue-400" />
                <span>Express HTTP Range Streaming (206)</span>
              </div>
              <div className="flex items-center space-x-2 text-gray-300">
                <Database className="w-3.5 h-3.5 text-purple-400" />
                <span>MySQL 8.0 Real-time Telemetry</span>
              </div>
              <div className="flex items-center space-x-2 text-gray-300">
                <Activity className="w-3.5 h-3.5 text-emerald-400" />
                <span>Bandwidth & Retention Analytics</span>
              </div>
            </div>
          </div>

        </div>

        <div className="border-t border-surface-border mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-gray-500">
          <p>© {new Date().getFullYear()} StreamMetrics Platform. Production Full-Stack Architecture.</p>
          <div className="flex items-center space-x-4 mt-4 sm:mt-0">
            <span>HTTP/1.1 Range Support</span>
            <span>•</span>
            <span>JWT Auth</span>
            <span>•</span>
            <span>Bcrypt Hashing</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
