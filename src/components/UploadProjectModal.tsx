import { DragEvent, FormEvent, useEffect, useState } from 'react';
import {
  FileArchive,
  ImagePlus,
  Loader2,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ProjectFormInput } from '../lib/firestoreService';
import {
  formatBytesToMb,
  getLocalCover,
  resizeImageToDataUrl,
  resolveAssetUrl,
  saveLocalCover,
} from '../lib/mediaUtils';
import {
  ActionType,
  BuildStatus,
  CoverTheme,
  ProjectCategory,
  ProjectItem,
  ReleaseNote,
  SAFE_URL_REGEX,
} from '../types';

interface UploadProjectModalProps {
  open: boolean;
  editingProject: ProjectItem | null;
  onClose: () => void;
  onSubmit: (data: ProjectFormInput, existingId?: string) => Promise<void>;
}

const COVER_PRESETS = [
  { label: '4x4 Barro', url: '/src/assets/images/cover_mud_rush_1798602954421.jpg', hero: '/src/assets/images/hero_mud_rush_1798602953368.jpg', theme: 'amber' as CoverTheme },
  { label: 'Aqua Skate', url: '/src/assets/images/cover_aqua_skate_1798602954588.jpg', hero: '/src/assets/images/cover_aqua_skate_1798602954588.jpg', theme: 'teal' as CoverTheme },
  { label: 'Rotor 3D', url: '/src/assets/images/cover_rotor_sim_1798602954341.jpg', hero: '/src/assets/images/cover_rotor_sim_1798602954341.jpg', theme: 'navy' as CoverTheme },
  { label: 'Shop Rosa', url: '/src/assets/images/cover_para_todas_1798602955558.jpg', hero: '/src/assets/images/cover_para_todas_1798602955558.jpg', theme: 'rose' as CoverTheme },
  { label: 'F1 Racing', url: '/src/assets/images/cover_f1_speed_1798602954861.jpg', hero: '/src/assets/images/cover_f1_speed_1798602954861.jpg', theme: 'emerald' as CoverTheme },
  { label: 'CAD 3D', url: '/src/assets/images/cover_cad_gear_bench_1798604467240.jpg', hero: '/src/assets/images/cover_cad_gear_bench_1798604467240.jpg', theme: 'slate' as CoverTheme },
];

const PLATFORM_OPTIONS = ['Android APK', 'HTML5', 'PC', '3D CAD', 'WebGL', 'Windows'];

export function UploadProjectModal({
  open,
  editingProject,
  onClose,
  onSubmit,
}: UploadProjectModalProps) {
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ProjectCategory>('Android APK');
  const [platforms, setPlatforms] = useState<string[]>(['Android APK']);
  const [version, setVersion] = useState('v1.0');
  const [sizeMb, setSizeMb] = useState('45');
  const [rating, setRating] = useState('4.9');
  const [ageRating, setAgeRating] = useState('3');
  const [actionType, setActionType] = useState<ActionType>('download');
  const [actionLabel, setActionLabel] = useState('Descargar APK');
  const [coverUrl, setCoverUrl] = useState(COVER_PRESETS[0].url);
  const [heroUrl, setHeroUrl] = useState(COVER_PRESETS[0].hero);
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const [detectedApkName, setDetectedApkName] = useState<string | null>(null);
  const [downloadUrl, setDownloadUrl] = useState('');
  const [playUrl, setPlayUrl] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [screenshotsText, setScreenshotsText] = useState('');
  const [releaseHistory, setReleaseHistory] = useState<ReleaseNote[]>([]);
  const [changelog, setChangelog] = useState('');
  const [featured, setFeatured] = useState(false);
  const [buildStatus, setBuildStatus] = useState<BuildStatus>('passing');
  const [coverTheme, setCoverTheme] = useState<CoverTheme>('amber');
  const [dragOver, setDragOver] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setDetectedApkName(null);
    if (editingProject) {
      setTitle(editingProject.title);
      setSubtitle(editingProject.subtitle);
      setDescription(editingProject.description);
      setCategory(editingProject.category);
      setPlatforms(editingProject.platforms);
      setVersion(editingProject.version);
      setSizeMb(String(editingProject.sizeMb));
      setRating(String(editingProject.rating));
      setAgeRating(editingProject.ageRating);
      setActionType(editingProject.actionType);
      setActionLabel(editingProject.actionLabel);
      setCoverUrl(editingProject.coverUrl);
      setHeroUrl(editingProject.heroUrl);
      setLocalPreview(getLocalCover(editingProject.id));
      setDownloadUrl(editingProject.downloadUrl);
      setPlayUrl(editingProject.playUrl);
      setVideoUrl(editingProject.videoUrl || '');
      setScreenshotsText((editingProject.screenshots || []).join('\n'));
      setReleaseHistory(editingProject.releaseHistory || []);
      setChangelog(editingProject.changelog);
      setFeatured(editingProject.featured);
      setBuildStatus(editingProject.buildStatus);
      setCoverTheme(editingProject.coverTheme);
    } else {
      setTitle('');
      setSubtitle('');
      setDescription('');
      setCategory('Android APK');
      setPlatforms(['Android APK']);
      setVersion('v1.0');
      setSizeMb('40');
      setRating('4.9');
      setAgeRating('3');
      setActionType('download');
      setActionLabel('Descargar APK');
      setCoverUrl(COVER_PRESETS[0].url);
      setHeroUrl(COVER_PRESETS[0].hero);
      setLocalPreview(null);
      setDownloadUrl('');
      setPlayUrl('');
      setVideoUrl('');
      setScreenshotsText('');
      setReleaseHistory([
        { version: 'v1.0', date: new Date().toISOString().slice(0, 10), notes: 'Lanzamiento inicial.', url: '' },
      ]);
      setChangelog('');
      setFeatured(false);
      setBuildStatus('passing');
      setCoverTheme('amber');
    }
  }, [open, editingProject]);

  if (!open) return null;

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    if (file.type.startsWith('image/')) {
      try {
        const resized = await resizeImageToDataUrl(file);
        setLocalPreview(resized);
        setError('');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error al cargar la imagen.');
      }
      return;
    }
    if (/\.(apk|aab|zip)$/i.test(file.name)) {
      setSizeMb(String(formatBytesToMb(file.size)));
      setDetectedApkName(file.name);
      if (!title.trim()) {
        setTitle(file.name.replace(/\.(apk|aab|zip)$/i, '').replace(/[_-]+/g, ' '));
      }
      setActionType('download');
      setActionLabel('Descargar APK');
      if (!platforms.includes('Android APK')) {
        setPlatforms((prev) => [...prev.slice(0, 5), 'Android APK']);
      }
      setError('');
    } else {
      setError('Sube una imagen (JPG/PNG/WebP) para portada o un archivo .apk/.zip para leer su peso.');
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    handleFiles(e.dataTransfer.files);
  };

  const togglePlatform = (plat: string) => {
    setPlatforms((prev) =>
      prev.includes(plat)
        ? prev.length > 1
          ? prev.filter((p) => p !== plat)
          : prev
        : prev.length < 6
          ? [...prev, plat]
          : prev
    );
  };

  const handleActionTypeChange = (next: ActionType) => {
    setActionType(next);
    if (next === 'download') setActionLabel('Descargar APK');
    if (next === 'play') setActionLabel('Jugar Ahora');
    if (next === 'sim') setActionLabel('Iniciar Sim');
  };

  const addHistoryRow = () => {
    if (releaseHistory.length >= 8) return;
    setReleaseHistory((prev) => [
      { version: '', date: new Date().toISOString().slice(0, 10), notes: '', url: '' },
      ...prev,
    ]);
  };

  const updateHistoryRow = (index: number, patch: Partial<ReleaseNote>) => {
    setReleaseHistory((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, ...patch } : row))
    );
  };

  const removeHistoryRow = (index: number) => {
    setReleaseHistory((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (title.trim().length < 2) {
      setError('El título debe tener al menos 2 caracteres.');
      return;
    }
    if (subtitle.trim().length < 2) {
      setError('Agrega un subtítulo breve.');
      return;
    }
    if (description.trim().length < 5) {
      setError('Agrega una descripción del juego o aplicación.');
      return;
    }
    const screenshots = screenshotsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 6);

    for (const urlVal of [coverUrl, heroUrl, downloadUrl, playUrl, videoUrl, ...screenshots]) {
      if (urlVal.trim() && !SAFE_URL_REGEX.test(urlVal.trim())) {
        setError('Las URLs deben comenzar con https://, http:// o ser un recurso local válido.');
        return;
      }
    }

    const generatedId =
      editingProject?.id ||
      title
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 64);

    if (localPreview && generatedId) {
      saveLocalCover(generatedId, localPreview);
    }

    setSubmitting(true);
    try {
      await onSubmit(
        {
          id: editingProject ? editingProject.id : generatedId,
          title,
          subtitle,
          description,
          category,
          platforms,
          version,
          sizeMb: Number(sizeMb) || 0,
          rating: Math.max(0, Math.min(5, Number(rating) || 4.8)),
          ageRating,
          actionType,
          actionLabel,
          coverUrl,
          heroUrl: heroUrl || coverUrl,
          downloadUrl,
          playUrl,
          videoUrl,
          screenshots,
          releaseHistory,
          changelog: changelog || releaseHistory[0]?.notes || '',
          featured,
          buildStatus,
          coverTheme,
        },
        editingProject?.id
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el proyecto.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputCls =
    'w-full rounded-xl border border-[#DDD7C9] dark:border-[#2A3A5A] bg-[#FAF8F4] dark:bg-[#101829] px-3 py-2 text-sm text-[#172133] dark:text-white placeholder:text-[#8A94A6] focus:outline-none focus:ring-2 focus:ring-[#316BFF]/40';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-5 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={editingProject ? 'Editar proyecto' : 'Subir Juego o Aplicación'}
    >
      <div
        className="w-full max-w-2xl my-auto rounded-2xl bg-white dark:bg-[#151E32] border border-[#E7E2D7] dark:border-[#24324F] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#EFECE4] dark:border-[#24324F]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#F05A4B]/12 text-[#F05A4B] flex items-center justify-center">
              <Upload className="w-4.5 h-4.5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-extrabold text-[#172133] dark:text-white">
                {editingProject ? 'Editar Proyecto' : 'Subir Juego / App'}
              </h2>
              <p className="text-xs text-[#5C667A] dark:text-[#9BA8C0]">
                Arrastra tu portada o APK, añade galería, video e historial de versiones.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="w-8 h-8 rounded-lg hover:bg-[#F1EEE7] dark:hover:bg-[#22304D] flex items-center justify-center text-[#5C667A] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 max-h-[78vh] overflow-y-auto space-y-4">
          {error && (
            <div className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          {/* Drag & Drop Zone for Cover Image or APK File */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            className={`rounded-2xl border-2 border-dashed p-4 transition-colors flex flex-col sm:flex-row items-center gap-4 ${
              dragOver
                ? 'border-[#316BFF] bg-[#316BFF]/8'
                : 'border-[#D8D2C4] dark:border-[#2C3C5E] bg-[#FAF8F4] dark:bg-[#101829]'
            }`}
          >
            <div className="w-16 h-20 rounded-xl overflow-hidden bg-[#162744] shrink-0 border border-[#E7E2D7] dark:border-[#24324F]">
              {localPreview || coverUrl ? (
                <img
                  src={localPreview || resolveAssetUrl(coverUrl)}
                  alt="Vista previa"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[#93C5FD]">
                  <ImagePlus className="w-5 h-5" />
                </div>
              )}
            </div>
            <div className="flex-1 text-center sm:text-left min-w-0">
              <p className="text-xs font-bold text-[#172133] dark:text-white">
                Arrastra tu imagen de portada (JPG/PNG) o archivo .APK
              </p>
              <p className="mt-0.5 text-[11px] text-[#5C667A] dark:text-[#9BA8C0]">
                {localPreview
                  ? 'Portada cargada localmente en este navegador. Para sincronizarla entre dispositivos, pega también una URL pública abajo.'
                  : 'Las imágenes se optimizan como vista previa local; los archivos .APK autocompletan el peso en MB.'}
              </p>
              {detectedApkName && (
                <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[#177E5B] dark:text-emerald-300">
                  <FileArchive className="w-3.5 h-3.5" />
                  <span>{detectedApkName} ({sizeMb} MB detectados)</span>
                </p>
              )}
            </div>
            <label className="shrink-0 rounded-xl bg-[#1E3A6D] hover:bg-[#152B52] text-white text-xs font-bold px-3.5 py-2 cursor-pointer transition-colors whitespace-nowrap">
              Elegir archivo
              <input
                type="file"
                accept="image/*,.apk,.aab,.zip"
                onChange={(e) => handleFiles(e.target.files)}
                className="hidden"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#3C4659] dark:text-[#C9D4E6] mb-1">
                Título del juego o app *
              </label>
              <input
                type="text"
                required
                maxLength={80}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ej: Turbo Drift 4x4"
                className={inputCls}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#3C4659] dark:text-[#C9D4E6] mb-1">
                Subtítulo corto *
              </label>
              <input
                type="text"
                required
                maxLength={220}
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="Ej: Simulador de derrapes y rutas de montaña."
                className={inputCls}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#3C4659] dark:text-[#C9D4E6] mb-1">
                Descripción completa *
              </label>
              <textarea
                required
                rows={3}
                maxLength={2000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className={inputCls}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3C4659] dark:text-[#C9D4E6] mb-1">
                Categoría
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ProjectCategory)}
                className={inputCls}
              >
                <option value="4x4 Racing">4x4 Racing</option>
                <option value="Water Skate">Water Skate</option>
                <option value="3D Simulators">Simuladores 3D</option>
                <option value="Android APK">Android APK</option>
                <option value="HTML5">HTML5</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3C4659] dark:text-[#C9D4E6] mb-1">
                Estado de build
              </label>
              <select
                value={buildStatus}
                onChange={(e) => setBuildStatus(e.target.value as BuildStatus)}
                className={inputCls}
              >
                <option value="passing">Publicada (OK)</option>
                <option value="building">Compilando</option>
                <option value="draft">Borrador (solo admin)</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#3C4659] dark:text-[#C9D4E6] mb-1.5">
                Plataformas
              </label>
              <div className="flex flex-wrap gap-2">
                {PLATFORM_OPTIONS.map((plat) => {
                  const active = platforms.includes(plat);
                  return (
                    <button
                      key={plat}
                      type="button"
                      onClick={() => togglePlatform(plat)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#1E3A6D] border-[#1E3A6D] text-white'
                          : 'bg-[#FAF8F4] dark:bg-[#101829] border-[#DDD7C9] dark:border-[#2A3A5A] text-[#4C576B] dark:text-[#A9B6CC]'
                      }`}
                    >
                      {plat}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3C4659] dark:text-[#C9D4E6] mb-1">
                Versión actual
              </label>
              <input
                type="text"
                maxLength={20}
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                placeholder="v1.0"
                className={inputCls}
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-[#3C4659] dark:text-[#C9D4E6] mb-1">
                  Tamaño (MB)
                </label>
                <input
                  type="number"
                  min={0}
                  max={50000}
                  step="0.1"
                  value={sizeMb}
                  onChange={(e) => setSizeMb(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3C4659] dark:text-[#C9D4E6] mb-1">
                  Rating
                </label>
                <input
                  type="number"
                  min={0}
                  max={5}
                  step="0.1"
                  value={rating}
                  onChange={(e) => setRating(e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3C4659] dark:text-[#C9D4E6] mb-1">
                Tipo de proyecto
              </label>
              <select
                value={actionType}
                onChange={(e) => handleActionTypeChange(e.target.value as ActionType)}
                className={inputCls}
              >
                <option value="download">Android APK (Descargar)</option>
                <option value="play">Web / HTML5 (Jugar aquí)</option>
                <option value="sim">Simulador Web 3D</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3C4659] dark:text-[#C9D4E6] mb-1">
                Texto del botón
              </label>
              <input
                type="text"
                maxLength={30}
                value={actionLabel}
                onChange={(e) => setActionLabel(e.target.value)}
                className={inputCls}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#3C4659] dark:text-[#C9D4E6] mb-1.5">
                Portadas rápidas
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {COVER_PRESETS.map((preset) => {
                  const selected = !localPreview && coverUrl === preset.url;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setLocalPreview(null);
                        setCoverUrl(preset.url);
                        setHeroUrl(preset.hero);
                        setCoverTheme(preset.theme);
                      }}
                      className={`rounded-lg p-1 border text-[10px] font-semibold transition-all cursor-pointer ${
                        selected
                          ? 'border-[#316BFF] ring-2 ring-[#316BFF]/25 bg-[#316BFF]/8 text-[#172133] dark:text-white'
                          : 'border-[#DDD7C9] dark:border-[#2A3A5A] text-[#5C667A] dark:text-[#9BA8C0]'
                      }`}
                    >
                      <div className="w-full h-11 rounded overflow-hidden bg-[#10213E] mb-1">
                        <img
                          src={resolveAssetUrl(preset.url)}
                          alt={preset.label}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <span className="block truncate">{preset.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3C4659] dark:text-[#C9D4E6] mb-1">
                URL de portada (sincronizada)
              </label>
              <input
                type="text"
                maxLength={1000}
                value={coverUrl}
                onChange={(e) => setCoverUrl(e.target.value)}
                placeholder="https://..."
                className={inputCls}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3C4659] dark:text-[#C9D4E6] mb-1">
                Video / Tráiler (YouTube URL)
              </label>
              <input
                type="text"
                maxLength={500}
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="https://youtube.com/watch?v=..."
                className={inputCls}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3C4659] dark:text-[#C9D4E6] mb-1">
                Enlace descarga (APK / ZIP)
              </label>
              <input
                type="text"
                maxLength={1000}
                value={downloadUrl}
                onChange={(e) => setDownloadUrl(e.target.value)}
                placeholder="https://github.com/.../app.apk"
                className={inputCls}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3C4659] dark:text-[#C9D4E6] mb-1">
                Enlace juego web (HTML5 iframe)
              </label>
              <input
                type="text"
                maxLength={1000}
                value={playUrl}
                onChange={(e) => setPlayUrl(e.target.value)}
                placeholder="https://tusitio.com/play"
                className={inputCls}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#3C4659] dark:text-[#C9D4E6] mb-1">
                Galería de capturas (una URL por línea, máx. 6)
              </label>
              <textarea
                rows={2}
                value={screenshotsText}
                onChange={(e) => setScreenshotsText(e.target.value)}
                placeholder="https://.../captura-1.jpg&#10;https://.../captura-2.jpg"
                className={inputCls}
              />
            </div>

            {/* Release History Editor */}
            <div className="sm:col-span-2 pt-2 border-t border-[#EFECE4] dark:border-[#24324F] space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-[#172133] dark:text-white">
                  Historial de versiones ({releaseHistory.length}/8)
                </label>
                <button
                  type="button"
                  onClick={addHistoryRow}
                  disabled={releaseHistory.length >= 8}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#316BFF] hover:underline disabled:opacity-40 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Agregar versión</span>
                </button>
              </div>
              <div className="space-y-2">
                {releaseHistory.map((row, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-12 gap-2 items-center bg-[#FAF8F4] dark:bg-[#101829] p-2 rounded-xl"
                  >
                    <input
                      type="text"
                      placeholder="v1.1"
                      maxLength={20}
                      value={row.version}
                      onChange={(e) => updateHistoryRow(idx, { version: e.target.value })}
                      className="col-span-3 rounded-lg border border-[#DDD7C9] dark:border-[#2A3A5A] bg-white dark:bg-[#151E32] px-2 py-1.5 text-xs text-[#172133] dark:text-white"
                    />
                    <input
                      type="text"
                      placeholder="2026-12-30"
                      maxLength={20}
                      value={row.date}
                      onChange={(e) => updateHistoryRow(idx, { date: e.target.value })}
                      className="col-span-3 rounded-lg border border-[#DDD7C9] dark:border-[#2A3A5A] bg-white dark:bg-[#151E32] px-2 py-1.5 text-xs text-[#172133] dark:text-white"
                    />
                    <input
                      type="text"
                      placeholder="Cambios principales..."
                      maxLength={300}
                      value={row.notes}
                      onChange={(e) => updateHistoryRow(idx, { notes: e.target.value })}
                      className="col-span-5 rounded-lg border border-[#DDD7C9] dark:border-[#2A3A5A] bg-white dark:bg-[#151E32] px-2 py-1.5 text-xs text-[#172133] dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => removeHistoryRow(idx)}
                      aria-label="Quitar versión"
                      className="col-span-1 flex justify-center text-[#8A94A6] hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="sm:col-span-2 flex items-center gap-2.5 pt-1">
              <input
                id="featuredCheckbox"
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="w-4 h-4 rounded accent-[#F05A4B]"
              />
              <label
                htmlFor="featuredCheckbox"
                className="text-xs font-semibold text-[#2A3548] dark:text-[#DCE5F4] cursor-pointer"
              >
                Mostrar en el carrusel principal (Lanzamiento destacado)
              </label>
            </div>
          </div>

          <div className="pt-3 border-t border-[#EFECE4] dark:border-[#24324F] flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2.5 text-xs font-semibold text-[#4C576B] dark:text-[#A9B6CC] hover:bg-[#F1EEE7] dark:hover:bg-[#22304D] transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-[#F05A4B] hover:bg-[#DF493A] disabled:opacity-60 text-white text-xs font-bold px-5 py-2.5 transition-colors cursor-pointer"
            >
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{editingProject ? 'Guardar cambios' : 'Publicar proyecto'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
