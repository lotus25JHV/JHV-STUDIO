import { useState } from 'react';
import {
  BadgeCheck,
  Check,
  Cloud,
  ExternalLink,
  Github,
  Globe,
  Link2,
  MessageSquareWarning,
  Pencil,
  Smartphone,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { ProjectItem, StudioProfile } from '../types';
import { DeveloperAvatar } from './StudioIllustrations';

interface SidebarProps {
  profile: StudioProfile;
  projects: ProjectItem[];
  isAdmin: boolean;
  onEditProfile: () => void;
  onOpenContact: () => void;
  onCopyToast: (msg: string) => void;
}

function formatCompact(value: number): string {
  if (value >= 1000) {
    return `${(value / 1000).toFixed(1).replace(/\.0$/, '')}K`;
  }
  return String(value);
}

export function Sidebar({
  profile,
  projects,
  isAdmin,
  onEditProfile,
  onOpenContact,
  onCopyToast,
}: SidebarProps) {
  const [copied, setCopied] = useState(false);

  const publishedCount = projects.filter((p) => p.buildStatus !== 'draft').length;
  const totalDownloads = projects.reduce((sum, p) => sum + p.downloads, 0);
  const totalStars = projects.reduce((sum, p) => sum + p.starsCount, 0);
  const usedMb = projects.reduce((sum, p) => sum + p.sizeMb, 0);
  const usedGb = usedMb / 1024;
  const limitGb = Math.max(1, profile.storageLimitGb);
  const pct = Math.min(100, Math.max(1, Math.round((usedGb / limitGb) * 100)));
  const hasBuilding = projects.some((p) => p.buildStatus === 'building');

  const SHARED_APP_URL =
    typeof window !== 'undefined' &&
    !window.location.hostname.includes('localhost') &&
    !window.location.hostname.includes('ais-dev-')
      ? `${window.location.origin}${import.meta.env.BASE_URL || '/'}`
      : 'https://ais-pre-ih6rthrwzc35owhh7kmdvp-180825837042.us-east1.run.app';
  const rawInstallLink = (profile.installBaseUrl || '').trim();
  const isPlaceholder =
    !rawInstallLink ||
    rawInstallLink.includes('jhvstudio.dev') ||
    rawInstallLink.includes('ais-dev-');
  const installLink = isPlaceholder ? SHARED_APP_URL : rawInstallLink;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(installLink);
      setCopied(true);
      onCopyToast('Enlace de instalación copiado');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      onCopyToast('No se pudo copiar el enlace');
    }
  };

  return (
    <aside className="flex flex-col gap-5">
      {/* Card 1: Developer Profile */}
      <section className="rounded-2xl bg-white dark:bg-[#151E32] border border-[#E7E2D7] dark:border-[#24324F] p-5 shadow-[0_8px_22px_-16px_rgba(23,33,51,0.18)]">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[15px] font-bold text-[#172133] dark:text-white">
            Perfil del Desarrollador
          </h2>
          {isAdmin && (
            <button
              type="button"
              onClick={onEditProfile}
              aria-label="Editar perfil del estudio"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#316BFF] hover:text-[#2356D8] cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Editar</span>
            </button>
          )}
        </div>

        <div className="mt-4 flex flex-col items-center text-center">
          <DeveloperAvatar size={86} />
          <div className="mt-3 flex items-center gap-1.5">
            <span className="font-display text-lg font-extrabold text-[#172133] dark:text-white">
              {profile.developerName}
            </span>
            <BadgeCheck className="w-4.5 h-4.5 text-[#316BFF] fill-[#316BFF]/15 shrink-0" />
          </div>
          <span className="text-xs font-medium text-[#647087] dark:text-[#98A6BE]">
            {profile.roleLabel}
          </span>

          {/* Skills as clean subtle text labels */}
          <p className="mt-3 text-xs text-[#4C576B] dark:text-[#B4C1D6] leading-relaxed">
            {profile.skills.join(' · ')}
          </p>

          {/* Metrics line */}
          <div className="mt-3 pt-3 border-t border-[#EFECE4] dark:border-[#24324F] w-full flex items-center justify-center gap-2 text-xs tabular-nums text-[#2A3548] dark:text-[#D9E2F2]">
            <span>
              <strong className="font-bold">{publishedCount}</strong> Publicados
            </span>
            <span className="text-[#B8C0CE]" aria-hidden="true">·</span>
            <span>
              <strong className="font-bold">{formatCompact(totalDownloads)}</strong> Descargas
            </span>
            <span className="text-[#B8C0CE]" aria-hidden="true">·</span>
            <span>
              <strong className="font-bold">{totalStars}</strong> Stars
            </span>
          </div>

          {/* Social links */}
          <div className="mt-4 flex items-center justify-center gap-4 text-[#5C667A] dark:text-[#9BA8C0]">
            {profile.githubUrl && (
              <a
                href={profile.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub"
                className="hover:text-[#172133] dark:hover:text-white transition-colors"
              >
                <Github className="w-4.5 h-4.5" />
              </a>
            )}
            {profile.twitterUrl && (
              <a
                href={profile.twitterUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="X / Twitter"
                className="hover:text-[#172133] dark:hover:text-white transition-colors"
              >
                <ExternalLink className="w-4.5 h-4.5" />
              </a>
            )}
            {profile.portfolioUrl && (
              <a
                href={profile.portfolioUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Sitio web"
                className="hover:text-[#172133] dark:hover:text-white transition-colors"
              >
                <Globe className="w-4.5 h-4.5" />
              </a>
            )}
          </div>
        </div>
      </section>

      {/* Card 2: Scan & Install APK (Mobile) */}
      <section className="rounded-2xl bg-white dark:bg-[#151E32] border border-[#E7E2D7] dark:border-[#24324F] p-5 shadow-[0_8px_22px_-16px_rgba(23,33,51,0.18)]">
        <div className="flex items-center gap-2 text-[#172133] dark:text-white">
          <Smartphone className="w-4.5 h-4.5 text-[#1E3A6D] dark:text-[#93C5FD]" />
          <h2 className="font-display text-[15px] font-bold">
            Escanear e Instalar APK
          </h2>
        </div>

        <div className="mt-3.5 flex items-center justify-between gap-3.5">
          <div className="flex-1 min-w-0">
            <p className="text-xs leading-relaxed text-[#5C667A] dark:text-[#9BA8C0]">
              Escanea con tu móvil para descargar las APKs de {profile.studioName} al instante.
            </p>
            <button
              type="button"
              onClick={handleCopyLink}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[#DCD6C8] dark:border-[#2C3C5E] bg-[#FAF8F4] dark:bg-[#1C2842] hover:bg-[#EFECE3] dark:hover:bg-[#243456] text-[#172133] dark:text-white text-xs font-semibold px-3 py-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#1F9E74]" />
                  <span>Copiado</span>
                </>
              ) : (
                <>
                  <Link2 className="w-3.5 h-3.5" />
                  <span>Copiar enlace</span>
                </>
              )}
            </button>
          </div>
          <div className="shrink-0 p-1.5 rounded-xl bg-white border border-[#E7E2D7]">
            <QRCodeSVG
              value={installLink}
              size={92}
              level="L"
              includeMargin
              fgColor="#172133"
            />
          </div>
        </div>
      </section>

      {/* Card 3: Storage & Build Status */}
      <section className="rounded-2xl bg-white dark:bg-[#151E32] border border-[#E7E2D7] dark:border-[#24324F] p-5 shadow-[0_8px_22px_-16px_rgba(23,33,51,0.18)]">
        <div className="flex items-center gap-2 text-[#172133] dark:text-white">
          <Cloud className="w-4.5 h-4.5 text-[#1E3A6D] dark:text-[#93C5FD]" />
          <h2 className="font-display text-[15px] font-bold">
            Almacenamiento y Builds
          </h2>
        </div>

        <div className="mt-3.5 flex items-center justify-between text-xs tabular-nums">
          <span className="font-semibold text-[#2A3548] dark:text-[#DCE5F4]">
            {usedGb < 1 ? `${usedMb} MB` : `${usedGb.toFixed(1)} GB`} / {limitGb} GB alojados
          </span>
          <span className="font-mono text-[#5C667A] dark:text-[#9BA8C0]">{pct}%</span>
        </div>

        <div className="mt-2 h-2 w-full rounded-full bg-[#ECE7DC] dark:bg-[#22304D] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#2F5EC4] transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>

        <div className="mt-4 flex items-center justify-between text-xs">
          <span className="text-[#5C667A] dark:text-[#9BA8C0]">Estado de builds:</span>
          <span
            className={`inline-flex items-center gap-1 font-semibold px-2 py-0.5 rounded-md ${
              hasBuilding
                ? 'bg-[#FEF3C7] text-[#92400E] dark:bg-amber-950/50 dark:text-amber-300'
                : 'bg-[#E5F7EF] text-[#177E5B] dark:bg-emerald-950/50 dark:text-emerald-300'
            }`}
          >
            <Check className="w-3.5 h-3.5" />
            <span>{hasBuilding ? 'Compilando' : 'Todas OK'}</span>
          </span>
        </div>

        <div className="mt-3.5 pt-3.5 border-t border-[#EFECE4] dark:border-[#24324F] flex items-end justify-between gap-3">
          <div>
            <p className="text-xs text-[#5C667A] dark:text-[#9BA8C0]">Descargas semanales</p>
            <p className="mt-0.5 font-display text-lg font-extrabold tabular-nums text-[#172133] dark:text-white">
              {formatCompact(profile.weeklyDownloads)}
            </p>
          </div>
          {/* Clean sparkline */}
          <svg
            width="104"
            height="34"
            viewBox="0 0 104 34"
            fill="none"
            aria-label="Tendencia de descargas semanales"
            className="shrink-0"
          >
            <path
              d="M2 28C14 27 20 18 32 19C44 20 50 11 62 12C74 13 82 22 92 10L102 4"
              stroke="#2F5EC4"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="102" cy="4" r="3" fill="#2F5EC4" />
          </svg>
        </div>

        <button
          type="button"
          onClick={onOpenContact}
          className="mt-4 w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#DDD7C9] dark:border-[#2A3A5A] bg-[#FAF8F4] dark:bg-[#1C2842] hover:bg-[#EFECE3] dark:hover:bg-[#243456] text-[#172133] dark:text-white text-xs font-semibold py-2 px-3 transition-colors cursor-pointer"
        >
          <MessageSquareWarning className="w-3.5 h-3.5 text-[#F05A4B]" />
          <span>Reportar bug o sugerencia</span>
        </button>
      </section>
    </aside>
  );
}
