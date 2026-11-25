import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { 
  Play, 
  Search, 
  Bookmark, 
  Clock, 
  Layers, 
  ShieldCheck, 
  User, 
  LogOut, 
  Menu, 
  X,
  Compass,
  Film
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

export default function Navbar() {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const searchRef = useRef(null);
  const userMenuRef = useRef(null);

  // Live search handler
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      setShowSearchResults(false);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const res = await api.get(`/videos/search?q=${encodeURIComponent(searchQuery)}`);
        if (res.data.success) {
          setSearchResults(res.data.data);
          setShowSearchResults(true);
        }
      } catch (e) {
        console.error('Search error:', e);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Click outside listener for dropdowns
  useEffect(() => {
    function handleClickOutside(e) {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowSearchResults(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/explore?search=${encodeURIComponent(searchQuery.trim())}`);
      setShowSearchResults(false);
    }
  };

  const isActive = (path) => location.pathname === path;

  return (
    <nav className="sticky top-0 z-50 bg-[#09090b]/90 backdrop-blur-md border-b border-surface-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Logo & Main Nav */}
          <div className="flex items-center space-x-8">
            <Link to="/" className="flex items-center space-x-2 group">
              <img src="/assets/streammetrics-logo.png" alt="StreamMetrics logo, Streaming Intelligence" className="w-28 sm:w-32 h-16 object-contain group-hover:scale-105 transition-transform" />
            </Link>

            {/* Desktop Navigation Links */}
            <div className="hidden md:flex items-center space-x-1">
              <Link 
                to="/" 
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive('/') ? 'text-white bg-surface-elevated' : 'text-gray-400 hover:text-white'
                }`}
              >
                Home
              </Link>
              <Link 
                to="/explore" 
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive('/explore') ? 'text-white bg-surface-elevated' : 'text-gray-400 hover:text-white'
                }`}
              >
                Explore
              </Link>
              <Link 
                to="/categories" 
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive('/categories') ? 'text-white bg-surface-elevated' : 'text-gray-400 hover:text-white'
                }`}
              >
                Categories
              </Link>
              <Link 
                to="/compare" 
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive('/compare') ? 'text-white bg-surface-elevated' : 'text-gray-400 hover:text-white'
                }`}
              >
                Compare
              </Link>
              {user && (
                <>
                  <Link 
                    to="/watchlist" 
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                      isActive('/watchlist') ? 'text-white bg-surface-elevated' : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    Watchlist
                  </Link>
                  <Link 
                    to="/history" 
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                      isActive('/history') ? 'text-white bg-surface-elevated' : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    History
                  </Link>
                </>
              )}
            </div>
          </div>

          {/* Search Bar with Autocomplete Dropdown */}
          <div className="hidden lg:block relative w-72" ref={searchRef}>
            <form onSubmit={handleSearchSubmit}>
              <div className="relative">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search movies, series, tags..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => searchResults.length > 0 && setShowSearchResults(true)}
                  className="w-full bg-surface text-sm text-gray-200 placeholder-gray-500 pl-9 pr-4 py-1.5 rounded-full border border-surface-border focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all"
                />
              </div>
            </form>

            {/* Live Search Results Popup */}
            {showSearchResults && searchResults.length > 0 && (
              <div className="absolute left-0 right-0 mt-2 bg-surface-elevated border border-surface-border rounded-xl shadow-2xl overflow-hidden z-50">
                <div className="p-2 border-b border-surface-border text-xs font-semibold text-gray-400 uppercase tracking-wider">
                  Top Results
                </div>
                <div className="max-h-80 overflow-y-auto divide-y divide-surface-border/50">
                  {searchResults.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => {
                        navigate(`/video/${item.id}`);
                        setShowSearchResults(false);
                        setSearchQuery('');
                      }}
                      className="flex items-center space-x-3 p-2.5 hover:bg-surface cursor-pointer transition-colors"
                    >
                      <img 
                        src={item.poster_path || '/placeholder.png'} 
                        alt={item.title} 
                        className="w-10 h-14 object-cover rounded bg-zinc-800 flex-shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold text-white truncate">{item.title}</div>
                        <div className="text-xs text-gray-400 flex items-center space-x-2 mt-0.5">
                          <span>{item.category_name}</span>
                          <span>•</span>
                          <span>{item.release_year}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <button
                  onClick={handleSearchSubmit}
                  className="w-full py-2 bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 text-xs font-semibold text-center transition-colors"
                >
                  View all results for "{searchQuery}"
                </button>
              </div>
            )}
          </div>

          {/* Right Action: User Menu or Auth Buttons */}
          <div className="flex items-center space-x-3">
            {isAdmin && (
              <Link 
                to="/admin/dashboard" 
                className="hidden sm:flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-purple-900/40 border border-purple-500/40 text-purple-300 hover:bg-purple-800/40 text-xs font-semibold tracking-wide transition-colors"
              >
                <ShieldCheck className="w-4 h-4 text-purple-400" />
                <span>Admin Studio</span>
              </Link>
            )}

            {user ? (
              <div className="relative" ref={userMenuRef}>
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center space-x-2 p-1.5 rounded-full hover:bg-surface-elevated transition-colors border border-transparent hover:border-surface-border"
                >
                  <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-purple-500 to-indigo-600 flex items-center justify-center text-white font-bold text-sm shadow">
                    {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                  </div>
                  <span className="hidden md:inline-block text-sm font-medium text-gray-200">
                    {user.name?.split(' ')[0]}
                  </span>
                </button>

                {userMenuOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-surface-elevated border border-surface-border rounded-xl shadow-2xl py-1.5 z-50">
                    <div className="px-4 py-2 border-b border-surface-border">
                      <p className="text-sm font-semibold text-white truncate">{user.name}</p>
                      <p className="text-xs text-gray-400 truncate">{user.email}</p>
                      <span className="inline-block mt-1 px-2 py-0.5 text-[10px] uppercase font-bold rounded bg-purple-500/20 text-purple-300">
                        {user.role}
                      </span>
                    </div>

                    {isAdmin && (
                      <Link
                        to="/admin/dashboard"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center space-x-2.5 px-4 py-2 text-sm text-purple-300 hover:bg-purple-900/30 transition-colors"
                      >
                        <ShieldCheck className="w-4 h-4 text-purple-400" />
                        <span>Admin Dashboard</span>
                      </Link>
                    )}

                    <Link
                      to="/watchlist"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center space-x-2.5 px-4 py-2 text-sm text-gray-300 hover:bg-surface transition-colors"
                    >
                      <Bookmark className="w-4 h-4 text-gray-400" />
                      <span>My Watchlist</span>
                    </Link>

                    <Link
                      to="/history"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center space-x-2.5 px-4 py-2 text-sm text-gray-300 hover:bg-surface transition-colors"
                    >
                      <Clock className="w-4 h-4 text-gray-400" />
                      <span>Watch History</span>
                    </Link>

                    <div className="border-t border-surface-border my-1"></div>

                    <button
                      onClick={() => {
                        setUserMenuOpen(false);
                        logout();
                        navigate('/');
                      }}
                      className="w-full flex items-center space-x-2.5 px-4 py-2 text-sm text-rose-400 hover:bg-rose-950/30 transition-colors text-left"
                    >
                      <LogOut className="w-4 h-4 text-rose-400" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <Link
                  to="/login"
                  className="px-3.5 py-1.5 text-sm font-medium text-gray-300 hover:text-white transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-1.5 text-sm font-semibold text-white bg-purple-600 hover:bg-purple-500 rounded-lg shadow-md shadow-purple-900/30 transition-all hover:shadow-purple-900/50"
                >
                  Join Now
                </Link>
              </div>
            )}

            {/* Mobile menu button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-lg text-gray-400 hover:text-white hover:bg-surface-elevated"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-surface-elevated border-b border-surface-border px-4 pt-2 pb-4 space-y-2">
          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-lg text-base font-medium text-gray-300 hover:text-white hover:bg-surface"
          >
            Home
          </Link>
          <Link
            to="/explore"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-lg text-base font-medium text-gray-300 hover:text-white hover:bg-surface"
          >
            Explore
          </Link>
          <Link
            to="/categories"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-lg text-base font-medium text-gray-300 hover:text-white hover:bg-surface"
          >
            Categories
          </Link>
          <Link
            to="/compare"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-lg text-base font-medium text-gray-300 hover:text-white hover:bg-surface"
          >
            Compare Videos
          </Link>
          {user && (
            <>
              <Link
                to="/watchlist"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-lg text-base font-medium text-gray-300 hover:text-white hover:bg-surface"
              >
                Watchlist
              </Link>
              <Link
                to="/history"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-lg text-base font-medium text-gray-300 hover:text-white hover:bg-surface"
              >
                Watch History
              </Link>
            </>
          )}
          {isAdmin && (
            <Link
              to="/admin/dashboard"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-lg text-base font-semibold text-purple-400 bg-purple-900/20"
            >
              Admin Dashboard
            </Link>
          )}
        </div>
      )}
    </nav>
  );
}
