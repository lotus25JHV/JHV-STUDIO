import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Flame, Play } from 'lucide-react';
import { ProjectItem } from '../types';
import { resolveAssetUrl } from '../lib/mediaUtils';

interface FeaturedCarouselProps {
  projects: ProjectItem[];
  onPrimaryAction: (project: ProjectItem) => void;
  onInspect: (project: ProjectItem) => void;
}

export function FeaturedCarousel({
  projects,
  onPrimaryAction,
  onInspect,
}: FeaturedCarouselProps) {
  const slides = projects.filter((p) => p.featured).slice(0, 5);
  const displaySlides = slides.length > 0 ? slides : projects.slice(0, 5);
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (activeIndex >= displaySlides.length) {
      setActiveIndex(0);
    }
  }, [activeIndex, displaySlides.length]);

  useEffect(() => {
    if (displaySlides.length <= 1 || paused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % displaySlides.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [displaySlides.length, paused]);

  if (displaySlides.length === 0) return null;

  const current = displaySlides[activeIndex] || displaySlides[0];
  const bgImage = resolveAssetUrl(current.heroUrl || current.coverUrl);

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + displaySlides.length) % displaySlides.length);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % displaySlides.length);
  };

  return (
    <section
      aria-label="Lanzamiento destacado"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative overflow-hidden rounded-2xl bg-[#111927] min-h-[290px] sm:min-h-[320px] shadow-[0_14px_34px_-12px_rgba(17,25,39,0.38)]"
    >
      {/* Background artwork */}
      {bgImage ? (
        <img
          key={current.id}
          src={bgImage}
          alt={current.title}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center sm:object-right transition-opacity duration-300"
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-[#162744] via-[#1C355E] to-[#0E1728]" />
      )}

      {/* Left-to-right readability scrim */}
      <div
        className="absolute inset-0 bg-gradient-to-r from-[#0C121D] via-[#0C121D]/88 to-[#0C121D]/18"
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 bg-gradient-to-t from-[#0C121D]/70 via-transparent to-[#0C121D]/15"
        aria-hidden="true"
      />

      {/* Content */}
      <div className="relative z-10 flex flex-col justify-between h-full min-h-[290px] sm:min-h-[320px] px-11 sm:px-14 py-7 sm:py-9">
        <div className="max-w-lg">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.06em] uppercase text-[#FBD14B] bg-[#FBD14B]/15 border border-[#FBD14B]/30 px-2.5 py-1 rounded-md">
            <Flame className="w-3.5 h-3.5" />
            <span>Lanzamiento destacado</span>
          </div>

          <h1
            onClick={() => onInspect(current)}
            className="mt-3.5 font-display text-2xl sm:text-4xl font-extrabold leading-[1.05] tracking-tight text-white uppercase cursor-pointer hover:text-[#FBD14B] transition-colors text-balance"
          >
            {current.title}
          </h1>

          <p className="mt-2.5 text-sm sm:text-[15px] leading-relaxed text-[#D8E0EE] max-w-md line-clamp-2">
            {current.subtitle}
          </p>

          {/* Compact unboxed specs matching reference */}
          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums text-[#E5ECF7]">
            <span>{current.version}</span>
            <span className="text-white/40" aria-hidden="true">·</span>
            {current.platforms.slice(0, 2).map((plat) => (
              <span key={plat} className="inline-flex items-center gap-2">
                <span>{plat}</span>
                <span className="text-white/40" aria-hidden="true">·</span>
              </span>
            ))}
            <span className="font-semibold text-white">{current.sizeMb} MB</span>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onPrimaryAction(current)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#F05A4B] hover:bg-[#DF493A] active:scale-[0.98] text-white text-sm font-bold px-5 py-2.5 shadow-sm transition-all cursor-pointer whitespace-nowrap"
            >
              {current.actionType === 'download' ? (
                <Download className="w-4 h-4" />
              ) : (
                <Play className="w-4 h-4 fill-current" />
              )}
              <span>Jugar / Descargar ahora</span>
            </button>
            <button
              type="button"
              onClick={() => onInspect(current)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/12 hover:bg-white/20 text-white text-sm font-semibold px-4 py-2.5 backdrop-blur-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              Ver detalles
            </button>
          </div>
        </div>

        {/* Pagination dots */}
        {displaySlides.length > 1 && (
          <div className="mt-6 flex items-center justify-center gap-2">
            {displaySlides.map((slide, idx) => (
              <button
                key={slide.id}
                type="button"
                aria-label={`Ir al destacado ${idx + 1}: ${slide.title}`}
                onClick={() => setActiveIndex(idx)}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  idx === activeIndex
                    ? 'w-5 bg-white'
                    : 'w-2 bg-white/40 hover:bg-white/70'
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Carousel arrows */}
      {displaySlides.length > 1 && (
        <>
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Proyecto destacado anterior"
            className="absolute left-2.5 sm:left-3.5 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white/85 hover:bg-white text-[#172133] flex items-center justify-center shadow transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Siguiente proyecto destacado"
            className="absolute right-2.5 sm:right-3.5 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white/85 hover:bg-white text-[#172133] flex items-center justify-center shadow transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </>
      )}
    </section>
  );
}
