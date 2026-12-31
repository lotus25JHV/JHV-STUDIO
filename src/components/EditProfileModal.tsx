import { FormEvent, useEffect, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { StudioProfile } from '../types';

interface EditProfileModalProps {
  open: boolean;
  profile: StudioProfile;
  onClose: () => void;
  onSave: (updates: Omit<StudioProfile, 'id' | 'ownerId' | 'updatedAt'>) => Promise<void>;
}

export function EditProfileModal({
  open,
  profile,
  onClose,
  onSave,
}: EditProfileModalProps) {
  const [studioName, setStudioName] = useState(profile.studioName);
  const [studioTagline, setStudioTagline] = useState(profile.studioTagline);
  const [developerName, setDeveloperName] = useState(profile.developerName);
  const [roleLabel, setRoleLabel] = useState(profile.roleLabel);
  const [skillsText, setSkillsText] = useState(profile.skills.join(', '));
  const [githubUrl, setGithubUrl] = useState(profile.githubUrl);
  const [twitterUrl, setTwitterUrl] = useState(profile.twitterUrl);
  const [portfolioUrl, setPortfolioUrl] = useState(profile.portfolioUrl);
  const [installBaseUrl, setInstallBaseUrl] = useState(profile.installBaseUrl);
  const [storageLimitGb, setStorageLimitGb] = useState(String(profile.storageLimitGb));
  const [weeklyDownloads, setWeeklyDownloads] = useState(String(profile.weeklyDownloads));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setStudioName(profile.studioName);
    setStudioTagline(profile.studioTagline);
    setDeveloperName(profile.developerName);
    setRoleLabel(profile.roleLabel);
    setSkillsText(profile.skills.join(', '));
    setGithubUrl(profile.githubUrl);
    setTwitterUrl(profile.twitterUrl);
    setPortfolioUrl(profile.portfolioUrl);
    setInstallBaseUrl(profile.installBaseUrl);
    setStorageLimitGb(String(profile.storageLimitGb));
    setWeeklyDownloads(String(profile.weeklyDownloads));
  }, [open, profile]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const skills = skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 10);
      await onSave({
        studioName,
        studioTagline,
        developerName,
        roleLabel,
        skills: skills.length > 0 ? skills : ['Unity', 'Android', 'HTML5'],
        githubUrl,
        twitterUrl,
        portfolioUrl,
        installBaseUrl,
        storageLimitGb: Number(storageLimitGb) || 50,
        weeklyDownloads: Number(weeklyDownloads) || 0,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const inputCls =
    'w-full rounded-xl border border-[#DDD7C9] dark:border-[#2A3A5A] bg-[#FAF8F4] dark:bg-[#101829] px-3 py-2 text-sm text-[#172133] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#316BFF]/40';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Editar perfil del estudio"
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#151E32] border border-[#E7E2D7] dark:border-[#24324F] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#EFECE4] dark:border-[#24324F]">
          <h2 className="font-display text-lg font-extrabold text-[#172133] dark:text-white">
            Editar Perfil y Estudio
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="w-8 h-8 rounded-lg hover:bg-[#F1EEE7] dark:hover:bg-[#22304D] flex items-center justify-center text-[#5C667A] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 max-h-[75vh] overflow-y-auto space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#3C4659] dark:text-[#C9D4E6] mb-1">
                Nombre del estudio
              </label>
              <input
                type="text"
                maxLength={60}
                value={studioName}
                onChange={(e) => setStudioName(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3C4659] dark:text-[#C9D4E6] mb-1">
                Subtítulo
              </label>
              <input
                type="text"
                maxLength={80}
                value={studioTagline}
                onChange={(e) => setStudioTagline(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#3C4659] dark:text-[#C9D4E6] mb-1">
                Desarrollador
              </label>
              <input
                type="text"
                maxLength={60}
                value={developerName}
                onChange={(e) => setDeveloperName(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3C4659] dark:text-[#C9D4E6] mb-1">
                Rol
              </label>
              <input
                type="text"
                maxLength={40}
                value={roleLabel}
                onChange={(e) => setRoleLabel(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3C4659] dark:text-[#C9D4E6] mb-1">
              Tecnologías (separadas por coma)
            </label>
            <input
              type="text"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3C4659] dark:text-[#C9D4E6] mb-1">
              Enlace QR global de APK
            </label>
            <input
              type="text"
              maxLength={300}
              value={installBaseUrl}
              onChange={(e) => setInstallBaseUrl(e.target.value)}
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#3C4659] dark:text-[#C9D4E6] mb-1">
                GitHub URL
              </label>
              <input
                type="text"
                maxLength={300}
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3C4659] dark:text-[#C9D4E6] mb-1">
                Sitio web / Portfolio
              </label>
              <input
                type="text"
                maxLength={300}
                value={portfolioUrl}
                onChange={(e) => setPortfolioUrl(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#3C4659] dark:text-[#C9D4E6] mb-1">
                Límite almacenamiento (GB)
              </label>
              <input
                type="number"
                min={1}
                max={1000}
                value={storageLimitGb}
                onChange={(e) => setStorageLimitGb(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3C4659] dark:text-[#C9D4E6] mb-1">
                Descargas semanales
              </label>
              <input
                type="number"
                min={0}
                value={weeklyDownloads}
                onChange={(e) => setWeeklyDownloads(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          <div className="pt-3 border-t border-[#EFECE4] dark:border-[#24324F] flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-xs font-semibold text-[#4C576B] dark:text-[#A9B6CC] hover:bg-[#F1EEE7] dark:hover:bg-[#22304D] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E3A6D] hover:bg-[#152B52] text-white text-xs font-bold px-5 py-2 cursor-pointer disabled:opacity-60"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Guardar perfil</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
