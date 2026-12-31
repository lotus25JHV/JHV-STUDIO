import { Check, Copy, ExternalLink, X } from 'lucide-react';
import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { ProjectItem } from '../types';

interface QrModalProps {
  project: ProjectItem | null;
  onClose: () => void;
}

export function QrModal({ project, onClose }: QrModalProps) {
  const [copied, setCopied] = useState(false);

  if (!project) return null;

  const SHARED_APP_URL =
    typeof window !== 'undefined' &&
    !window.location.hostname.includes('localhost') &&
    !window.location.hostname.includes('ais-dev-')
      ? `${window.location.origin}${import.meta.env.BASE_URL || '/'}`
      : 'https://ais-pre-ih6rthrwzc35owhh7kmdvp-180825837042.us-east1.run.app';
  const candidate = project.downloadUrl || project.playUrl || '';
  const targetUrl =
    candidate &&
    !candidate.includes('jhvstudio.dev') &&
    !candidate.includes('ais-dev-')
      ? candidate
      : `${SHARED_APP_URL}#${project.id}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(targetUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors gracefully
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Código QR de ${project.title}`}
    >
      <div
        className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#151E32] border border-[#E7E2D7] dark:border-[#24324F] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-extrabold text-[#172133] dark:text-white leading-tight">
              {project.title}
            </h3>
            <p className="mt-1 text-xs font-mono tabular-nums text-[#5C667A] dark:text-[#9BA8C0]">
              {project.version} · {project.sizeMb} MB · {project.category}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="w-8 h-8 rounded-lg hover:bg-[#F1EEE7] dark:hover:bg-[#22304D] flex items-center justify-center text-[#5C667A] dark:text-[#9BA8C0] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-5 flex flex-col items-center">
          <div className="p-3 rounded-2xl bg-white border border-[#E7E2D7] shadow-inner">
            <QRCodeSVG
              value={targetUrl}
              size={200}
              level="L"
              includeMargin
              fgColor="#172133"
            />
          </div>
          <p className="mt-3 text-center text-xs text-[#5C667A] dark:text-[#9BA8C0]">
            Escanea con la cámara de tu teléfono para abrir o instalar al instante.
          </p>
        </div>

        <div className="mt-5 flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#DCD6C8] dark:border-[#2C3C5E] bg-[#FAF8F4] dark:bg-[#1C2842] hover:bg-[#EFECE3] dark:hover:bg-[#243456] text-[#172133] dark:text-white text-xs font-semibold py-2.5 px-3 transition-colors cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-[#1F9E74]" />
                <span>Copiado</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                <span>Copiar enlace</span>
              </>
            )}
          </button>
          <a
            href={targetUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#316BFF] hover:bg-[#2356D8] text-white text-xs font-semibold py-2.5 px-4 transition-colors"
          >
            <ExternalLink className="w-4 h-4" />
            <span>Abrir</span>
          </a>
        </div>
      </div>
    </div>
  );
}
