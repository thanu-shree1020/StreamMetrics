import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Info, Play, Sparkles, Star } from 'lucide-react';

function getGenres(video) {
  if (Array.isArray(video.genres)) return video.genres.filter(Boolean).slice(0, 2).join(', ');
  return typeof video.genres === 'string' ? video.genres : '';
}

export default function FeaturedVideoCarousel({ videos = [], onPreview }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [failedImageId, setFailedImageId] = useState(null);
  const touchStartX = useRef(null);
  const video = videos[activeIndex];
  const canRotate = videos.length > 1;

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updatePreference = () => setPrefersReducedMotion(mediaQuery.matches);
    updatePreference();
    mediaQuery.addEventListener?.('change', updatePreference);
    return () => mediaQuery.removeEventListener?.('change', updatePreference);
  }, []);

  useEffect(() => {
    setActiveIndex(index => Math.min(index, Math.max(videos.length - 1, 0)));
  }, [videos.length]);

  useEffect(() => {
    if (!canRotate || isHovered || prefersReducedMotion) return undefined;
    const timer = window.setTimeout(() => {
      setActiveIndex(index => (index + 1) % videos.length);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [activeIndex, canRotate, isHovered, prefersReducedMotion, videos.length]);

  const selectVideo = (index) => {
    setActiveIndex((index + videos.length) % videos.length);
  };

  const handleKeyDown = (event) => {
    if (event.key === 'ArrowLeft' && canRotate) {
      event.preventDefault();
      selectVideo(activeIndex - 1);
    } else if (event.key === 'ArrowRight' && canRotate) {
      event.preventDefault();
      selectVideo(activeIndex + 1);
    }
  };

  const handleTouchEnd = (event) => {
    if (touchStartX.current === null || !canRotate) return;
    const delta = event.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) < 45) return;
    selectVideo(activeIndex + (delta < 0 ? 1 : -1));
  };

  if (!video) {
    return (
      <section className="mx-auto flex min-h-[320px] max-w-7xl items-center px-4 sm:px-6 lg:px-8" aria-label="Featured videos">
        <div className="w-full rounded-3xl border border-surface-border bg-gradient-to-r from-[#11101b] via-[#100d19] to-[#0b101b] px-6 py-12 text-center sm:px-12">
          <Sparkles className="mx-auto mb-3 h-7 w-7 text-purple-400" aria-hidden="true" />
          <h1 className="text-2xl font-black text-white sm:text-3xl">Featured on StreamMetrics</h1>
          <p className="mt-2 text-sm text-gray-400">Featured titles will appear here when available.</p>
        </div>
      </section>
    );
  }

  const imageSrc = video.thumbnail_path || video.poster_path;
  const genres = getGenres(video);
  const hasRating = Number(video.total_ratings) > 0 && Number.isFinite(Number(video.avg_rating));

  return (
    <section
      className="relative isolate flex min-h-[460px] w-full items-end overflow-hidden bg-gradient-to-br from-indigo-950/70 via-[#140d20] to-[#09090b] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-purple-400 sm:min-h-[500px] lg:aspect-[21/9] lg:max-h-[640px]"
      aria-label="Featured videos"
      aria-roledescription="carousel"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onTouchStart={event => { touchStartX.current = event.touches[0].clientX; }}
      onTouchEnd={handleTouchEnd}
    >
      {imageSrc && failedImageId !== video.id && (
        <img
          key={video.id}
          src={imageSrc}
          alt={`${video.title} poster`}
          loading="eager"
          decoding="async"
          onError={() => setFailedImageId(video.id)}
          className="featured-carousel-fade absolute inset-0 z-0 h-full w-full object-cover object-center brightness-[0.65]"
        />
      )}
      <div className="absolute inset-0 z-10 bg-gradient-to-t from-[#09090b] via-[#09090b]/55 to-[#09090b]/10" aria-hidden="true" />
      <div className="absolute inset-0 z-10 bg-gradient-to-r from-[#09090b]/80 via-[#09090b]/35 to-transparent" aria-hidden="true" />

      <div key={`content-${video.id}`} className="featured-carousel-fade relative z-20 mx-auto w-full max-w-7xl px-5 pb-16 pt-20 sm:px-8 sm:pb-20 lg:px-12">
        <div className="max-w-2xl space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-purple-600 px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-white">
              Featured {canRotate ? `${activeIndex + 1} of ${videos.length}` : 'Presentation'}
            </span>
            {video.category_name && <span className="rounded-md border border-surface-border bg-surface-elevated/80 px-2.5 py-1 text-xs font-semibold text-gray-200 backdrop-blur">{video.category_name}</span>}
            {genres && <span className="rounded-md border border-surface-border bg-surface-elevated/80 px-2.5 py-1 text-xs font-semibold text-gray-200 backdrop-blur">{genres}</span>}
            {hasRating && (
              <span className="flex items-center gap-1 rounded border border-amber-500/30 bg-amber-500/20 px-2 py-0.5 text-xs font-bold text-amber-300">
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" aria-hidden="true" />
                {Number(video.avg_rating).toFixed(1)}
              </span>
            )}
            <span className="text-xs font-medium text-gray-300">
              {[video.language, video.release_year, video.duration_seconds > 0 ? `${Math.round(video.duration_seconds / 60)} min` : null].filter(Boolean).join(' · ')}
            </span>
          </div>

          <h1 className="text-3xl font-black tracking-tight text-white drop-shadow-md sm:text-5xl lg:text-6xl">{video.title}</h1>
          {(video.synopsis || video.description) && (
            <p className="line-clamp-3 text-sm leading-relaxed text-gray-200 drop-shadow sm:text-base">{video.synopsis || video.description}</p>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link to={`/video/${video.id}`} className="flex items-center gap-2 rounded-xl bg-purple-600 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-purple-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-300">
              <Info className="h-4 w-4" aria-hidden="true" />
              <span>View Details</span>
            </Link>
            <Link to={`/watch/${video.id}`} className="flex items-center gap-2 rounded-xl border border-white/15 bg-surface-elevated/80 px-5 py-3 text-sm font-semibold text-white backdrop-blur transition-colors hover:bg-surface-highlight focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-300">
              <Play className="h-4 w-4 fill-white" aria-hidden="true" />
              <span>Watch Full Video</span>
            </Link>
            {onPreview && (
              <button type="button" onClick={() => onPreview(video)} className="flex items-center gap-2 rounded-xl border border-surface-border bg-[#09090b]/55 px-5 py-3 text-sm font-semibold text-gray-100 backdrop-blur transition-colors hover:bg-surface-highlight focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-300">
                <Sparkles className="h-4 w-4 text-purple-300" aria-hidden="true" />
                <span>Preview</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {canRotate && (
        <>
          <button type="button" onClick={() => selectVideo(activeIndex - 1)} aria-label="Previous featured video" className="absolute left-3 top-1/2 z-30 -translate-y-1/2 rounded-full border border-white/20 bg-black/45 p-2.5 text-white backdrop-blur transition hover:bg-purple-700/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-300 sm:left-6 sm:p-3">
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <button type="button" onClick={() => selectVideo(activeIndex + 1)} aria-label="Next featured video" className="absolute right-3 top-1/2 z-30 -translate-y-1/2 rounded-full border border-white/20 bg-black/45 p-2.5 text-white backdrop-blur transition hover:bg-purple-700/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-300 sm:right-6 sm:p-3">
            <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </button>
          <div className="absolute bottom-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2" aria-label="Choose featured video">
            {videos.map((item, index) => (
              <button
                key={item.id}
                type="button"
                aria-label={`Show featured video ${index + 1}: ${item.title}`}
                aria-current={index === activeIndex ? 'true' : undefined}
                onClick={() => selectVideo(index)}
                className={`h-2.5 rounded-full transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${index === activeIndex ? 'w-7 bg-purple-400' : 'w-2.5 bg-white/55 hover:bg-white'}`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
