import { useEffect, useRef, useState } from 'react';
import {
  ExternalLink,
  Gamepad2,
  Maximize2,
  Minimize2,
  RotateCcw,
  X,
} from 'lucide-react';
import { ProjectItem } from '../types';
import { resolveAssetUrl } from '../lib/mediaUtils';

interface WebPlayerModalProps {
  project: ProjectItem | null;
  onClose: () => void;
  onOpenDetails: (project: ProjectItem) => void;
}

export function WebPlayerModal({
  project,
  onClose,
  onOpenDetails,
}: WebPlayerModalProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  if (!project) return null;

  const hasEmbedUrl = Boolean(project.playUrl && /^https?:\/\//i.test(project.playUrl));

  const toggleFullscreen = async () => {
    if (!containerRef.current) return;
    try {
      if (!document.fullscreenElement) {
        await containerRef.current.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // ignore unsupported fullscreen errors
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-2 sm:p-5"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Reproductor de ${project.title}`}
    >
      <div
        ref={containerRef}
        className="w-full max-w-5xl rounded-2xl overflow-hidden bg-[#0E1626] border border-[#24324F] shadow-2xl flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between gap-3 px-4 py-3 bg-[#152036] border-b border-[#24324F] text-white shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-[#FBD14B] text-[#172133] flex items-center justify-center shrink-0">
              <Gamepad2 className="w-4.5 h-4.5" />
            </span>
            <div className="min-w-0">
              <h3 className="font-display text-sm sm:text-base font-extrabold truncate">
                {project.title}
              </h3>
              <p className="text-[11px] font-mono text-[#9FB0CC] truncate">
                {project.version} · {project.category} · Reproductor HTML5
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {hasEmbedUrl && (
              <>
                <button
                  type="button"
                  onClick={() => setReloadKey((k) => k + 1)}
                  title="Reiniciar juego"
                  aria-label="Reiniciar juego"
                  className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <a
                  href={project.playUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Abrir en nueva pestaña"
                  aria-label="Abrir en nueva pestaña"
                  className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  title={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
                  aria-label={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
                  className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
                >
                  {isFullscreen ? (
                    <Minimize2 className="w-4 h-4" />
                  ) : (
                    <Maximize2 className="w-4 h-4" />
                  )}
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar reproductor"
              className="w-8 h-8 rounded-lg bg-[#F05A4B] hover:bg-[#DF493A] flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Viewport */}
        <div className="relative w-full aspect-video bg-[#080D18] flex-1 min-h-[300px]">
          {hasEmbedUrl ? (
            <iframe
              key={reloadKey}
              src={project.playUrl}
              title={project.title}
              allow="fullscreen; autoplay; gamepad"
              sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-forms"
              className="w-full h-full border-0"
            />
          ) : (
            <div className="relative w-full h-full flex flex-col items-center justify-center p-6 text-center overflow-hidden">
              {project.heroUrl || project.coverUrl ? (
                <img
                  src={resolveAssetUrl(project.heroUrl || project.coverUrl)}
                  alt={project.title}
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover opacity-25 blur-[2px]"
                />
              ) : null}
              <div className="relative z-10 max-w-md space-y-3">
                <div className="mx-auto w-14 h-14 rounded-2xl bg-[#FBD14B]/18 border border-[#FBD14B]/40 text-[#FBD14B] flex items-center justify-center">
                  <Gamepad2 className="w-7 h-7" />
                </div>
                <h4 className="font-display text-xl font-extrabold text-white">
                  Build HTML5 lista para conectar
                </h4>
                <p className="text-xs sm:text-sm text-[#C7D3E8] leading-relaxed">
                  Aún no se ha configurado la URL del juego web para <strong>{project.title}</strong>. Edita el proyecto y pega tu enlace HTML5 / WebGL (por ejemplo de itch.io, GitHub Pages o tu servidor) para jugarlo aquí mismo en pantalla completa.
                </p>
                <div className="pt-2 flex items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenDetails(project);
                    }}
                    className="rounded-xl bg-[#F05A4B] hover:bg-[#DF493A] text-white text-xs font-bold px-4 py-2.5 transition-colors cursor-pointer"
                  >
                    Ver ficha del proyecto
                  </button>
                  {project.downloadUrl && (
                    <a
                      href={project.downloadUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold px-4 py-2.5 transition-colors"
                    >
                      Descargar APK
                    </a>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
