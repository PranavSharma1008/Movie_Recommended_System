import React from 'react';
import { Link } from 'react-router-dom';

/**
 * Official Movie+ Crest Icon
 */
export const MoviePlusIcon = ({ className = 'h-10 w-auto' }) => (
  <img
    src="/logo.png"
    alt="Movie+ Logo"
    aria-label="Movie+ Logo"
    className={`object-contain select-none drop-shadow-[0_4px_14px_rgba(245,197,24,0.22)] ${className}`}
  />
);

/**
 * Universal Brand Logo Component for Movie+
 * Combines the official gold Movie+ emblem with the crisp MOVIE+ wordmark
 */
export const BrandLogo = ({ size = 'md', to = '/', showText = true, className = '' }) => {
  const iconSizes = {
    sm: 'h-8 w-auto',
    md: 'h-10 sm:h-11 w-auto',
    lg: 'h-16 sm:h-20 w-auto',
    xl: 'h-24 sm:h-28 w-auto'
  };

  const textSizes = {
    sm: 'text-base',
    md: 'text-xl',
    lg: 'text-3xl',
    xl: 'text-4xl'
  };

  const plusSizes = {
    sm: 'text-lg font-black',
    md: 'text-2xl font-black -ml-0.5',
    lg: 'text-3xl font-black -ml-0.5',
    xl: 'text-5xl font-black -ml-1'
  };

  const content = (
    <div className={`inline-flex items-center gap-2.5 group cursor-pointer ${className}`}>
      <div className="shrink-0 transition-transform duration-300 group-hover:scale-105">
        <MoviePlusIcon className={iconSizes[size] || iconSizes.md} />
      </div>
      {showText && (
        <span
          className={`brand-wordmark font-display font-black tracking-tight text-white flex items-center leading-none ${
            textSizes[size] || textSizes.md
          }`}
        >
          <span>MOVIE</span>
          <span
            className={`bg-gradient-to-tr from-rose-500 via-cinema-accent to-amber-400 bg-clip-text text-transparent drop-shadow-sm ${
              plusSizes[size] || plusSizes.md
            }`}
          >
            +
          </span>
        </span>
      )}
    </div>
  );

  if (to) {
    return (
      <Link to={to} className="inline-flex focus:outline-none">
        {content}
      </Link>
    );
  }

  return content;
};
