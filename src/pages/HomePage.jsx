import React from 'react';
import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { HeroBanner } from '../components/HeroBanner';
import { MovieCarousel } from '../components/MovieCarousel';
import { useMovies } from '../context/MovieContext';

const QUICK_GENRE_PILLS = [
  { label: 'All Cinema', to: '/discover' },
  { label: 'Indian Cinema', to: '/discover?genre=Indian+Cinema' },
  { label: 'Sci-Fi', to: '/discover?genre=Science+Fiction' },
  { label: 'Action', to: '/discover?genre=Action' },
  { label: 'Thriller', to: '/discover?genre=Thriller' },
  { label: 'Drama', to: '/discover?genre=Drama' },
  { label: 'Comedy', to: '/discover?genre=Comedy' },
  { label: 'Crime', to: '/discover?genre=Crime' },
  { label: 'Animation', to: '/discover?genre=Animation' }
];

export const HomePage = () => {
  const {
    trendingMovies,
    popularMovies,
    topRatedMovies,
    recentlyReleasedMovies,
    indianMovies,
    personalizedRecommendations,
    watched
  } = useMovies();

  return (
    <div className="min-h-screen">
      {/* Cinematic Hero Spotlight Banner */}
      <HeroBanner />

      {/* Quick Editorial Navigation Strip */}
      <div className="relative z-20 -mt-6 sm:-mt-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="glass-panel rounded-2xl p-3 sm:p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 shrink-0 mr-1">
              <Compass className="w-3.5 h-3.5 text-cinema-cyan" />
              Browse:
            </span>
            {QUICK_GENRE_PILLS.map((pill) => (
              <Link
                key={pill.label}
                to={pill.to}
                className="px-3 py-1.5 rounded-xl bg-white/[0.05] hover:bg-cinema-accent text-slate-200 hover:text-white border border-white/[0.08] text-xs font-semibold whitespace-nowrap transition-all"
              >
                {pill.label}
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content Movie Sections */}
      <div className="relative z-20 space-y-2 pt-2">
        <MovieCarousel
          title="Recommended For You"
          subtitle={
            (watched || []).length > 0
              ? 'AI-tailored matches based on your watched films & content-similarity vectors'
              : 'Diverse discovery selections — watch and mark any movie to unlock personalized recommendations!'
          }
          movies={(personalizedRecommendations || []).slice(0, 10)}
          viewAllLink="/recommendations"
          badge="AI Powered"
          showMatchScore={true}
        />

        <MovieCarousel
          title="Trending Movies"
          subtitle="What cinema lovers and critics are actively watching right now"
          movies={trendingMovies}
          viewAllLink="/discover?sort=popularity"
          badge="Top Trending"
        />

        {indianMovies && indianMovies.length > 0 && (
          <MovieCarousel
            title="Indian Cinema & Blockbusters"
            subtitle="Critically acclaimed Indian masterworks, timeless classics, and cultural phenomena"
            movies={indianMovies}
            viewAllLink="/discover?genre=Indian+Cinema"
            badge="Indian Cinema"
          />
        )}

        <MovieCarousel
          title="Popular Worldwide"
          subtitle="Blockbusters with massive audience viewership and global acclaim"
          movies={popularMovies}
          viewAllLink="/discover?sort=popularity"
        />

        <MovieCarousel
          title="Top Rated Masterpieces"
          subtitle="Highest scored cinema history classics rated 8.4+ by audience consensus"
          movies={topRatedMovies}
          viewAllLink="/discover?sort=rating"
          badge="Critically Acclaimed"
        />

        <MovieCarousel
          title="Recently Released"
          subtitle="Fresh theatrical premieres and newly minted cinematic experiences"
          movies={recentlyReleasedMovies}
          viewAllLink="/discover?sort=year"
          badge="Fresh Premieres"
        />
      </div>
    </div>
  );
};
