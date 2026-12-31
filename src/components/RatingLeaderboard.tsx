import { useMemo, useState } from 'react';
import {
  Award,
  Globe,
  Heart,
  RotateCcw,
  Smartphone,
  Star,
} from 'lucide-react';
import { isApkProject, ProjectItem } from '../types';
import { RatingSummary } from '../lib/firestoreService';
import { getLocalCover, resolveAssetUrl } from '../lib/mediaUtils';

interface RatingLeaderboardProps {
  projects: ProjectItem[];
  ratingSummaries: Record<string, RatingSummary>;
  starredIds: Set<string>;
  isAdmin: boolean;
  onInspect: (project: ProjectItem) => void;
  onToggleStar: (project: ProjectItem) => void;
  onResetMetrics: () => void;
}

type TableTab = 'all' | 'games' | 'apps';

export function RatingLeaderboard({
  projects,
  ratingSummaries,
  starredIds,
  isAdmin,
  onInspect,
  onToggleStar,
  onResetMetrics,
}: RatingLeaderboardProps) {
  const [tab, setTab] = useState<TableTab>('all');

  const rows = useMemo(() => {
    const filtered = projects.filter((proj) => {
      const isApk = isApkProject(proj);
      const isAppCategory = proj.category === 'Android APK';
      if (tab === 'apps') return isApk || isAppCategory;
      if (tab === 'games') return !isAppCategory;
      return true;
    });

    return filtered
      .map((proj) => {
        const live = ratingSummaries[proj.id];
        const avg = live ? live.average : proj.rating;
        const votes = live ? live.count : 0;
        return { proj, avg, votes };
      })
      .sort(
        (a, b) =>
          b.avg - a.avg ||
          b.votes - a.votes ||
          b.proj.starsCount - a.proj.starsCount ||
          b.proj.downloads - a.proj.downloads
      );
  }, [projects, ratingSummaries, tab]);

  const hasNonZero =
    projects.some((p) => p.downloads > 0 || p.starsCount > 0 || p.rating > 0);

  return (
    <section
      aria-label="Tabla de valoración de juegos y aplicaciones"
      className="rounded-2xl bg-white dark:bg-[#151E32] border border-[#E7E2D7] dark:border-[#24324F] p-5 shadow-[0_8px_22px_-16px_rgba(23,33,51,0.18)]"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <Award className="w-5 h-5 text-[#F5A623]" />
          <div>
            <h2 className="font-display text-lg font-extrabold text-[#172133] dark:text-white leading-tight">
              Tabla de Valoración
            </h2>
            <p className="text-xs text-[#5C667A] dark:text-[#9BA8C0]">
              Calificaciones, estrellas y descargas reales de juegos y aplicaciones.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex items-center gap-0.5 p-1 rounded-xl bg-[#FAF8F4] dark:bg-[#101829] border border-[#E7E2D7] dark:border-[#24324F]"
            role="tablist"
            aria-label="Filtrar tabla de valoración"
          >
            {(
              [
                { id: 'all', label: 'Todos' },
                { id: 'games', label: 'Juegos' },
                { id: 'apps', label: 'Aplicaciones' },
              ] as { id: TableTab; label: string }[]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={tab === item.id}
                onClick={() => setTab(item.id)}
                className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  tab === item.id
                    ? 'bg-[#1B3B6F] text-white'
                    : 'text-[#5C667A] dark:text-[#9BA8C0] hover:text-[#172133] dark:hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {isAdmin && hasNonZero && (
            <button
              type="button"
              onClick={onResetMetrics}
              title="Poner descargas, estrellas y valoración inicial en 0"
              className="inline-flex items-center gap-1 rounded-xl border border-[#DDD7C9] dark:border-[#2A3A5A] bg-[#FAF8F4] dark:bg-[#101829] hover:bg-[#EFECE3] dark:hover:bg-[#1C2842] text-[11px] font-semibold text-[#4C576B] dark:text-[#A9B6CC] px-2.5 py-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Poner en 0</span>
            </button>
          )}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#EFECE4] dark:border-[#24324F] text-[11px] font-semibold uppercase tracking-wide text-[#6B768B] dark:text-[#8E9DB5]">
              <th className="py-2.5 pr-3 w-10">#</th>
              <th className="py-2.5 px-2">Proyecto</th>
              <th className="py-2.5 px-2 whitespace-nowrap">Tipo</th>
              <th className="py-2.5 px-2 text-right whitespace-nowrap">Descargas</th>
              <th className="py-2.5 px-2 text-right whitespace-nowrap">Estrellas</th>
              <th className="py-2.5 px-2 text-right whitespace-nowrap">Valoración</th>
              <th className="py-2.5 pl-2 text-right whitespace-nowrap">Acción</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F2EFE8] dark:divide-[#1F2D47] text-xs">
            {rows.map(({ proj, avg, votes }, idx) => {
              const isApk = isApkProject(proj);
              const localCover = getLocalCover(proj.id);
              const thumb = localCover || resolveAssetUrl(proj.coverUrl);
              const starred = starredIds.has(proj.id);
              return (
                <tr
                  key={proj.id}
                  className="hover:bg-[#FAF8F4] dark:hover:bg-[#1A263E] transition-colors"
                >
                  <td className="py-2.5 pr-3 font-mono font-bold tabular-nums text-[#5C667A] dark:text-[#9BA8C0]">
                    {idx + 1}
                  </td>
                  <td className="py-2.5 px-2">
                    <button
                      type="button"
                      onClick={() => onInspect(proj)}
                      className="flex items-center gap-2.5 text-left group cursor-pointer"
                    >
                      <span className="w-9 h-11 rounded-md overflow-hidden bg-[#10213E] shrink-0 border border-[#E7E2D7] dark:border-[#24324F]">
                        {thumb ? (
                          <img
                            src={thumb}
                            alt={proj.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : null}
                      </span>
                      <span className="min-w-0">
                        <span className="block font-bold text-[#172133] dark:text-white group-hover:text-[#316BFF] transition-colors truncate max-w-[190px] sm:max-w-[260px]">
                          {proj.title}
                        </span>
                        <span className="block text-[11px] font-mono text-[#6B768B] dark:text-[#8E9DB5]">
                          {proj.version} · {proj.sizeMb} MB
                        </span>
                      </span>
                    </button>
                  </td>
                  <td className="py-2.5 px-2 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#4C576B] dark:text-[#B4C1D6]">
                      {isApk ? (
                        <>
                          <Smartphone className="w-3.5 h-3.5 text-[#5B6472] dark:text-[#9BA8C0]" />
                          <span>APK</span>
                        </>
                      ) : (
                        <>
                          <Globe className="w-3.5 h-3.5 text-[#5B6472] dark:text-[#9BA8C0]" />
                          <span>Web</span>
                        </>
                      )}
                    </span>
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums font-semibold text-[#2A3548] dark:text-[#DCE5F4]">
                    {proj.downloads.toLocaleString('es-ES')}
                  </td>
                  <td className="py-2.5 px-2 text-right">
                    <button
                      type="button"
                      onClick={() => onToggleStar(proj)}
                      title={starred ? 'Quitar estrella' : 'Dar estrella'}
                      className={`inline-flex items-center gap-1 font-mono tabular-nums font-semibold cursor-pointer transition-colors ${
                        starred
                          ? 'text-[#E04334]'
                          : 'text-[#4C576B] dark:text-[#B4C1D6] hover:text-[#E04334]'
                      }`}
                    >
                      <Heart className={`w-3.5 h-3.5 ${starred ? 'fill-current' : ''}`} />
                      <span>{proj.starsCount}</span>
                    </button>
                  </td>
                  <td className="py-2.5 px-2 text-right whitespace-nowrap">
                    {avg > 0 ? (
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums font-bold text-[#172133] dark:text-white">
                        <Star className="w-3.5 h-3.5 fill-[#F5A623] text-[#F5A623]" />
                        <span>{avg.toFixed(1)}</span>
                        {votes > 0 && (
                          <span className="font-normal text-[#6B768B] dark:text-[#8E9DB5]">
                            ({votes})
                          </span>
                        )}
                      </span>
                    ) : (
                      <span className="text-[11px] font-medium text-[#7C8699] dark:text-[#8A98B0]">
                        Sin votos
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 pl-2 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onInspect(proj)}
                      className="rounded-lg bg-[#1E3A6D] hover:bg-[#152B52] text-white text-[11px] font-bold px-3 py-1.5 transition-colors cursor-pointer"
                    >
                      Valorar
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
