import React from 'react';
import { Film, Compass, Bookmark, User, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BrandLogo } from './BrandLogo';

export const Footer = () => {
  return (
    <footer className="mt-24 border-t border-white/[0.08] bg-cinema-950/95 backdrop-blur-xl pt-12 pb-8 text-slate-300 text-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-10">
          {/* Brand & Tagline */}
          <div className="md:col-span-2 space-y-4">
            <BrandLogo size="md" />

            <p className="text-sm font-semibold text-slate-200 leading-relaxed max-w-md">
              Your destination for curated global &amp; Indian cinema, personalized recommendations, and seamless theater streaming.
            </p>
          </div>

          {/* Quick Navigation Links */}
          <div>
            <h4 className="font-bold text-white uppercase tracking-wider text-xs mb-3.5">
              Navigation
            </h4>
            <ul className="space-y-2.5 font-semibold">
              <li>
                <Link to="/" className="text-slate-300 hover:text-white transition-colors flex items-center gap-2">
                  <Film className="w-3.5 h-3.5 text-cinema-accent" />
                  <span>Home</span>
                </Link>
              </li>
              <li>
                <Link to="/discover" className="text-slate-300 hover:text-white transition-colors flex items-center gap-2">
                  <Compass className="w-3.5 h-3.5 text-cinema-cyan" />
                  <span>Discover Movies</span>
                </Link>
              </li>
              <li>
                <Link to="/recommendations" className="text-slate-300 hover:text-white transition-colors flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span>For You</span>
                </Link>
              </li>
              <li>
                <Link to="/watchlist" className="text-slate-300 hover:text-white transition-colors flex items-center gap-2">
                  <Bookmark className="w-3.5 h-3.5 text-cinema-accent" />
                  <span>Watchlist &amp; Playlists</span>
                </Link>
              </li>
              <li>
                <Link to="/profile" className="text-slate-300 hover:text-white transition-colors flex items-center gap-2">
                  <User className="w-3.5 h-3.5 text-slate-300" />
                  <span>Profile</span>
                </Link>
              </li>
            </ul>
          </div>

          {/* Explore Genres */}
          <div>
            <h4 className="font-bold text-white uppercase tracking-wider text-xs mb-3.5">
              Popular Genres
            </h4>
            <ul className="space-y-2.5 font-semibold">
              <li>
                <Link to="/discover?genre=Indian+Cinema" className="text-slate-300 hover:text-white transition-colors">
                  Indian Cinema &amp; Bollywood
                </Link>
              </li>
              <li>
                <Link to="/discover?genre=Action" className="text-slate-300 hover:text-white transition-colors">
                  Action &amp; Thriller
                </Link>
              </li>
              <li>
                <Link to="/discover?genre=Science+Fiction" className="text-slate-300 hover:text-white transition-colors">
                  Science Fiction &amp; Space
                </Link>
              </li>
              <li>
                <Link to="/discover?genre=Drama" className="text-slate-300 hover:text-white transition-colors">
                  Drama &amp; Classics
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-6 border-t border-white/[0.08] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-semibold text-slate-300">
          <p>© 2026 Movie+. All rights reserved.</p>
          <div className="flex items-center gap-2">
            <span className="text-white font-bold">Curated Cinema</span>
            <span>•</span>
            <span className="text-slate-300">Personalized Discovery</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
