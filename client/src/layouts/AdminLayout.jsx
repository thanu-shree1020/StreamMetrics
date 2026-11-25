import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Film, 
  UploadCloud, 
  Layers, 
  Users, 
  Star, 
  BarChart3, 
  Activity, 
  Wifi, 
  FileSpreadsheet, 
  Bell, 
  Settings, 
  UserCircle, 
  LogOut, 
  ChevronRight, 
  Play, 
  Menu, 
  X,
  ExternalLink
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AdminLayout() {
  const { user, logout, isAdmin, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // If loading or not admin, guard admin area
  if (loading) {
    return (
      <div className="min-h-screen bg-[#09090b] flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-purple-500/20 border-t-purple-500 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="min-h-screen bg-[#09090b] flex items-center justify-center p-4">
        <div className="max-w-md w-full p-8 bg-surface-elevated rounded-2xl border border-surface-border text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-rose-950 text-rose-400 flex items-center justify-center mx-auto">
            <LogOut className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-white">Administrator Access Required</h2>
          <p className="text-xs text-gray-400">
            This management studio is restricted to authorized platform administrators.
          </p>
          <div className="flex items-center justify-center space-x-3 pt-2">
            <Link to="/" className="px-4 py-2 bg-surface hover:bg-surface-highlight border border-surface-border rounded-xl text-xs font-semibold text-gray-300">
              Return Home
            </Link>
            <Link to="/login" className="px-4 py-2 bg-purple-600 hover:bg-purple-500 rounded-xl text-xs font-bold text-white shadow">
              Sign In as Admin
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Navigation Items matching specification section 9
  const navSections = [
    {
      group: 'Core Management',
      items: [
        { label: 'Overview', path: '/admin/dashboard', icon: LayoutDashboard },
        { label: 'Content Management', path: '/admin/content', icon: Film },
        { label: 'Video Upload', path: '/admin/upload', icon: UploadCloud },
        { label: 'Categories & Genres', path: '/admin/categories', icon: Layers },
        { label: 'User Management', path: '/admin/users', icon: Users },
        { label: 'Ratings & Reviews', path: '/admin/reviews', icon: Star }
      ]
    },
    {
      group: 'Telemetry & Analytics',
      items: [
        { label: 'Viewership Analytics', path: '/admin/analytics/viewership', icon: BarChart3 },
        { label: 'Bandwidth Analytics', path: '/admin/analytics/bandwidth', icon: Wifi },
        { label: 'Streaming Performance', path: '/admin/analytics/performance', icon: Activity },
        { label: 'Reports', path: '/admin/reports', icon: FileSpreadsheet }
      ]
    },
    {
      group: 'Administration',
      items: [
        { label: 'Notifications', path: '/admin/notifications', icon: Bell },
        { label: 'Settings', path: '/admin/settings', icon: Settings },
        { label: 'Admin Profile', path: '/admin/profile', icon: UserCircle }
      ]
    }
  ];

  return (
    <div className="min-h-screen bg-[#09090b] text-gray-100 flex">
      
      {/* Sidebar for Desktop */}
      <aside className="hidden lg:flex flex-col w-64 bg-[#0e0e13] border-r border-surface-border fixed inset-y-0 z-30">
        
        {/* Brand */}
        <div className="h-16 px-6 flex items-center justify-between border-b border-surface-border">
          <Link to="/" className="flex items-center space-x-2">
            <img src="/assets/streammetrics-logo.png" alt="StreamMetrics logo, Streaming Intelligence" className="w-32 h-16 object-contain shrink-0" />
          </Link>
        </div>

        {/* Navigation list */}
        <div className="flex-1 overflow-y-auto px-4 py-5 space-y-6">
          {navSections.map((sec, idx) => (
            <div key={idx} className="space-y-1">
              <div className="px-3 text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2">
                {sec.group}
              </div>
              {sec.items.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.path;

                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    className={`flex items-center space-x-3 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                      isActive
                        ? 'bg-purple-600 text-white shadow-md shadow-purple-900/30'
                        : 'text-gray-400 hover:text-white hover:bg-surface-elevated'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-purple-400'}`} />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          ))}
        </div>

        {/* Bottom Profile & Sign out */}
        <div className="p-4 border-t border-surface-border bg-[#0a0a0f] space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-purple-600 flex items-center justify-center font-bold text-xs text-white">
                {user.name?.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-white truncate">{user.name}</p>
                <span className="text-[10px] text-purple-400 uppercase font-bold">Admin</span>
              </div>
            </div>
            <button
              onClick={() => {
                logout();
                navigate('/');
              }}
              title="Sign Out"
              className="p-1.5 rounded-lg text-gray-400 hover:text-rose-400 hover:bg-surface transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>

          <Link
            to="/"
            className="w-full flex items-center justify-center space-x-1.5 py-1.5 rounded-lg bg-surface hover:bg-surface-highlight text-[11px] font-semibold text-gray-300 transition-colors"
          >
            <ExternalLink className="w-3 h-3 text-purple-400" />
            <span>Switch to Viewer Website</span>
          </Link>
        </div>

      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
        
        {/* Top Header */}
        <header className="h-16 bg-[#09090b]/90 backdrop-blur-md border-b border-surface-border sticky top-0 z-20 px-4 sm:px-8 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-gray-400 hover:text-white"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-xs text-gray-400 hidden sm:flex items-center space-x-2">
              <span className="text-purple-400 font-bold uppercase tracking-wider">StreamMetrics Studio</span>
              <span>/</span>
              <span className="text-white capitalize">{location.pathname.split('/').pop() || 'Dashboard'}</span>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-2 text-xs font-medium text-emerald-400 bg-emerald-950/40 border border-emerald-800/40 px-2.5 py-1 rounded-lg">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span className="hidden sm:inline">MySQL Database Live</span>
            </div>

            <Link
              to="/"
              className="px-3 py-1.5 rounded-lg bg-purple-600/20 text-purple-300 hover:bg-purple-600/30 border border-purple-500/30 text-xs font-semibold flex items-center space-x-1.5 transition-colors"
            >
              <span>View Site</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </header>

        {/* Content Outlet */}
        <main className="flex-1 p-4 sm:p-8">
          <Outlet />
        </main>

      </div>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div 
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="relative w-64 bg-[#0e0e13] border-r border-surface-border flex flex-col z-10">
            <div className="h-16 px-6 flex items-center justify-between border-b border-surface-border">
              <img src="/assets/streammetrics-logo.png" alt="StreamMetrics logo, Streaming Intelligence" className="w-28 h-16 object-contain" />
              <button onClick={() => setSidebarOpen(false)} className="text-gray-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {navSections.map((sec, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="px-3 text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2">
                    {sec.group}
                  </div>
                  {sec.items.map((item) => (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      onClick={() => setSidebarOpen(false)}
                      className="flex items-center space-x-3 px-3 py-2 rounded-xl text-xs font-semibold text-gray-300 hover:text-white hover:bg-surface-elevated"
                    >
                      <item.icon className="w-4 h-4 text-purple-400" />
                      <span>{item.label}</span>
                    </NavLink>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
