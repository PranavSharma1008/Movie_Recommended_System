import React, { useState, useEffect, useRef } from 'react';
import { NavLink, Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Film,
  Search,
  Bookmark,
  User,
  LogOut,
  Menu,
  X,
  Compass,
  CheckCircle,
  Sparkles,
  Sun,
  Moon
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useMovies } from '../context/MovieContext';
import { useTheme } from '../context/ThemeContext';
import { GlobalSearchModal } from './GlobalSearchModal';
import { BrandLogo } from './BrandLogo';

export const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const { watchlist, watched } = useMovies();
  const { isDark, toggleTheme } = useTheme();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const menuRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setIsMobileMenuOpen(false);
    setIsUserMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setIsUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const navLinks = [
    { name: 'Home', path: '/', icon: Film },
    { name: 'Discover', path: '/discover', icon: Compass },
    { name: 'For You', path: '/recommendations', icon: Sparkles },
    {
      name: 'Watchlist',
      path: '/watchlist',
      icon: Bookmark,
      badge: (watchlist || []).length
    },
    { name: 'Profile', path: '/profile', icon: User }
  ];

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${
          !isDark || isScrolled
            ? `glass-nav ${isScrolled ? 'py-2.5' : 'py-3'}`
            : 'bg-gradient-to-b from-cinema-950/90 via-cinema-950/50 to-transparent py-4'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          {/* Brand Logo */}
          <BrandLogo size="md" />

          {/* Desktop Navigation Pill Track */}
          <nav className="hidden lg:flex items-center gap-1 p-1 rounded-2xl bg-white/[0.04] border border-white/[0.07] backdrop-blur-md">
            {navLinks.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) =>
                    `relative px-3.5 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 ${
                      isActive
                        ? 'text-white bg-white/[0.12] shadow-sm'
                        : 'text-slate-300 hover:text-white hover:bg-white/[0.05]'
                    }`
                  }
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.name}</span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="ml-0.5 px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-cinema-accent text-white tabular-nums">
                      {item.badge}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </nav>

          {/* Compact Tablet Nav */}
          <nav className="hidden md:flex lg:hidden items-center gap-1">
            {navLinks.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) =>
                    `px-2.5 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
                      isActive ? 'text-white bg-white/[0.12]' : 'text-slate-300 hover:text-white'
                    }`
                  }
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.name}</span>
                </NavLink>
              );
            })}
          </nav>

          {/* Right Header Actions */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Dark / Light Mode Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.09] text-slate-300 hover:text-white transition-all"
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-600" />}
            </button>

            {/* Global Search Trigger */}
            <button
              onClick={() => setIsSearchOpen(true)}
              className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.09] hover:border-white/20 text-slate-400 hover:text-white transition-all text-xs"
              aria-label="Open search dialog"
            >
              <Search className="w-3.5 h-3.5 text-slate-300" />
              <span className="hidden sm:inline text-slate-300">Search...</span>
              <kbd className="hidden sm:inline-block px-1.5 py-0.5 rounded text-[10px] font-mono bg-cinema-950/90 text-slate-400 border border-white/10">
                ⌘K
              </kbd>
            </button>

            {/* User Dropdown / Sign In CTA */}
            {isAuthenticated ? (
              <div className="relative" ref={menuRef}>
                <button
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className="flex items-center gap-2 p-1 pl-1.5 pr-3 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.09] transition-all group"
                  aria-expanded={isUserMenuOpen}
                >
                  <img
                    src={
                      user?.avatar ||
                      'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80'
                    }
                    alt={user?.name || 'User'}
                    className="w-7 h-7 rounded-full object-cover ring-2 ring-cinema-accent/70"
                  />
                  <span className="hidden sm:inline text-xs font-semibold text-slate-200 group-hover:text-white max-w-[100px] truncate">
                    {user?.name?.split(' ')[0]}
                  </span>
                </button>

                {isUserMenuOpen && (
                  <div className="absolute right-0 mt-2.5 w-64 rounded-2xl glass-panel py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                    <div className="px-4 py-3 border-b border-white/10">
                      <p className="text-sm font-bold text-white truncate">{user?.name}</p>
                      <p className="text-xs text-slate-400 truncate mt-0.5">{user?.email}</p>
                      <div className="flex items-center gap-3 mt-2.5 pt-2.5 border-t border-white/[0.06] text-[11px] text-slate-300 tabular-nums">
                        <span className="flex items-center gap-1">
                          <Bookmark className="w-3 h-3 text-cinema-accent" />
                          {(watchlist || []).length} saved
                        </span>
                        <span className="text-slate-600">•</span>
                        <span className="flex items-center gap-1">
                          <CheckCircle className="w-3 h-3 text-emerald-400" />
                          {(watched || []).length} watched
                        </span>
                      </div>
                    </div>

                    <div className="py-1">
                      <Link
                        to="/recommendations"
                        className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-200 hover:text-white hover:bg-white/[0.06] transition-colors"
                      >
                        <Sparkles className="w-4 h-4 text-cinema-cyan" />
                        Personalized Picks
                      </Link>
                      <Link
                        to="/profile"
                        className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-200 hover:text-white hover:bg-white/[0.06] transition-colors"
                      >
                        <User className="w-4 h-4 text-slate-400" />
                        My Profile & Preferences
                      </Link>
                    </div>

                    <div className="pt-1 border-t border-white/10">
                      <button
                        onClick={() => {
                          logout();
                          navigate('/login');
                        }}
                        className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-rose-400 hover:bg-rose-500/10 transition-colors text-left"
                      >
                        <LogOut className="w-4 h-4 text-rose-400" />
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <Link
                to="/login"
                className="px-4 py-2 rounded-xl bg-cinema-accent hover:bg-cinema-accentHover text-white text-xs font-bold shadow-glow-red transition-all"
              >
                Sign In
              </Link>
            )}

            {/* Mobile menu hamburger toggle */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="md:hidden p-2 rounded-xl text-slate-300 hover:text-white bg-white/[0.06] border border-white/10"
              aria-label="Toggle menu"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {isMobileMenuOpen && (
          <div className="md:hidden px-4 pt-3 pb-5 glass-nav border-t border-white/10 mt-2.5 animate-in slide-in-from-top-4 duration-200">
            <nav className="flex flex-col gap-1">
              {navLinks.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    className={({ isActive }) =>
                      `flex items-center justify-between px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                        isActive
                          ? 'text-white bg-white/[0.1]'
                          : 'text-slate-300 hover:text-white hover:bg-white/[0.05]'
                      }`
                    }
                  >
                    <div className="flex items-center gap-3">
                      <Icon className="w-4 h-4" />
                      <span>{item.name}</span>
                    </div>
                    {item.badge !== undefined && item.badge > 0 && (
                      <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-cinema-accent text-white tabular-nums">
                        {item.badge}
                      </span>
                    )}
                  </NavLink>
                );
              })}

              {isAuthenticated && (
                <div className="pt-3 mt-2 border-t border-white/10 flex items-center justify-between px-2">
                  <div className="flex items-center gap-2">
                    <img
                      src={user?.avatar}
                      alt={user?.name}
                      className="w-8 h-8 rounded-full object-cover"
                    />
                    <div className="text-left">
                      <p className="text-xs font-semibold text-white">{user?.name}</p>
                      <p className="text-[10px] text-slate-400">{user?.email}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      logout();
                      navigate('/login');
                    }}
                    className="p-2 rounded-lg text-rose-400 hover:bg-rose-500/10"
                    title="Sign Out"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              )}
            </nav>
          </div>
        )}
      </header>

      {/* Global Search Dialog */}
      <GlobalSearchModal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
    </>
  );
};
