import { useState } from 'react';
import { Globe, QrCode, Smartphone, Star } from 'lucide-react';
import { isApkProject, ProjectItem } from '../types';
import { getLocalCover, resolveAssetUrl } from '../lib/mediaUtils';
import { BlueprintFallbackCover } from './StudioIllustrations';

interface ProjectCardProps {
  project: ProjectItem;
  studioName: string;
  displayRating?: number;
  onInspect: (project: ProjectItem) => void;
  onPrimaryAction: (project: ProjectItem) => void;
  onOpenQr: (project: ProjectItem) => void;
}

const ACTION_BUTTON_STYLES: Record<string, string> = {
  amber: 'bg-[#316BFF] hover:bg-[#2356D8] text-white',
  teal: 'bg-[#34D19E] hover:bg-[#25B889] text-[#083024]',
  navy: 'bg-[#F05A4B] hover:bg-[#DF493A] text-white',
  rose: 'bg-[#34D19E] hover:bg-[#25B889] text-[#083024]',
  emerald: 'bg-[#F05A4B] hover:bg-[#DF493A] text-white',
  slate: 'bg-[#1E3A6D] hover:bg-[#152B52] text-white',
};

const HEADER_BAR_STYLES: Record<string, string> = {
  amber: 'bg-[#1E3A6D]/90 text-white',
  teal: 'bg-[#0E6A85]/90 text-white',
  navy: 'bg-[#18305E]/90 text-white',
  rose: 'bg-[#C96B84]/90 text-white',
  emerald: 'bg-[#1E3A6D]/90 text-white',
  slate: 'bg-[#0F2445]/95 text-white',
};

export function ProjectCard({
  project,
  studioName,
  displayRating,
  onInspect,
  onPrimaryAction,
  onOpenQr,
}: ProjectCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const localCover = getLocalCover(project.id);
  const effectiveCover = localCover || resolveAssetUrl(project.coverUrl);
  const showImage = Boolean(effectiveCover) && !imgFailed;
  const buttonStyle = ACTION_BUTTON_STYLES[project.coverTheme] || ACTION_BUTTON_STYLES.amber;
  const barStyle = HEADER_BAR_STYLES[project.coverTheme] || HEADER_BAR_STYLES.amber;
  const platformShort = project.platforms.slice(0, 2).join(' / ');
  const isApk = isApkProject(project);
  const effectiveRating = displayRating ?? project.rating;

  return (
    <article className="group flex flex-col rounded-2xl bg-white dark:bg-[#151E32] border border-[#E7E2D7] dark:border-[#24324F] p-2.5 shadow-[0_6px_18px_-12px_rgba(23,33,51,0.18)] hover:shadow-[0_12px_26px_-14px_rgba(23,33,51,0.28)] transition-all">
      {/* Vertical poster */}
      <button
        type="button"
        onClick={() => onInspect(project)}
        className="relative w-full aspect-[3/4] rounded-xl overflow-hidden text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#316BFF]"
      >
        {showImage ? (
          <img
            src={effectiveCover}
            alt={project.title}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <BlueprintFallbackCover title={project.title} />
        )}

        {/* Top mini studio bar */}
        <div
          className={`absolute top-0 inset-x-0 flex items-center justify-between px-2 py-1 text-[9px] font-bold tracking-wide uppercase backdrop-blur-xs ${barStyle}`}
        >
          <span className="truncate">{studioName}</span>
          <span className="truncate max-w-[58%] opacity-90 text-right">{platformShort}</span>
        </div>

        {/* Title overlay scrim */}
        {showImage && (
          <div
            className={`absolute inset-x-0 top-5 h-24 bg-gradient-to-b ${
              project.coverTheme === 'rose'
                ? 'from-[#A84F68]/75 via-[#A84F68]/35 to-transparent'
                : 'from-[#0C1524]/82 via-[#0C1524]/42 to-transparent'
            }`}
            aria-hidden="true"
          />
        )}

        {showImage && (
          <div className="absolute top-6 inset-x-2.5">
            <h3 className="font-display text-[15px] font-extrabold leading-[1.05] text-white uppercase tracking-tight drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)] text-balance line-clamp-2">
              {project.title}
            </h3>
          </div>
        )}

        {/* Draft notice */}
        {project.buildStatus === 'draft' && (
          <div className="absolute bottom-2.5 right-2 bg-[#172133]/90 text-[#FBD14B] text-[9px] font-bold px-1.5 py-0.5 rounded uppercase">
            Borrador
          </div>
        )}

        {/* Platform badge (gray square: mobile phone for APK, globe for web) */}
        <div
          className="absolute bottom-2 left-2 w-7 h-7 rounded-md bg-[#5B6472]/90 backdrop-blur-xs border border-white/60 text-white flex items-center justify-center shadow-sm"
          title={isApk ? 'Android APK' : 'Web / HTML5'}
          aria-label={isApk ? 'Android APK' : 'Web / HTML5'}
        >
          {isApk ? (
            <Smartphone className="w-4 h-4" />
          ) : (
            <Globe className="w-4 h-4" />
          )}
        </div>
      </button>

      {/* Metadata line */}
      <div className="mt-2.5 px-0.5 flex items-center justify-center gap-1.5 text-[11px] font-mono tabular-nums text-[#4E596E] dark:text-[#A9B6CC] whitespace-nowrap">
        <span>{project.version}</span>
        <span aria-hidden="true">·</span>
        <span>{project.sizeMb} MB</span>
        <span aria-hidden="true">·</span>
        {effectiveRating > 0 ? (
          <span className="inline-flex items-center gap-0.5 text-[#172133] dark:text-white font-semibold">
            <Star className="w-3 h-3 fill-[#F5A623] text-[#F5A623]" />
            {effectiveRating.toFixed(1)}
          </span>
        ) : (
          <span className="inline-flex items-center gap-0.5 text-[#8690A2] dark:text-[#6D7C96] font-semibold">
            <Star className="w-3 h-3" />
            —
          </span>
        )}
      </div>

      {/* Action button + QR square */}
      <div className="mt-2 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPrimaryAction(project)}
          className={`flex-1 h-9 rounded-lg text-[11px] font-bold px-2.5 transition-colors cursor-pointer whitespace-nowrap truncate ${buttonStyle}`}
        >
          {project.actionLabel}
        </button>
        <button
          type="button"
          onClick={() => onOpenQr(project)}
          aria-label={`Ver código QR de ${project.title}`}
          title="Código QR para móvil"
          className="w-9 h-9 shrink-0 rounded-lg border border-[#E2DDD1] dark:border-[#2C3C5E] bg-[#FAF8F4] dark:bg-[#1C2842] hover:bg-[#EFECE3] dark:hover:bg-[#243456] text-[#172133] dark:text-[#DCE5F4] flex items-center justify-center transition-colors cursor-pointer"
        >
          <QrCode className="w-4 h-4" />
        </button>
      </div>
    </article>
  );
}
