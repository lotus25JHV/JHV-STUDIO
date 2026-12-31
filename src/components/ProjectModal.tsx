import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  Check,
  Download,
  Heart,
  History,
  Image as ImageIcon,
  Loader2,
  Pencil,
  Play,
  QrCode,
  Send,
  Share2,
  Star,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  addProjectFeedback,
  deleteProjectFeedback,
  fetchProjectFeedback,
} from '../lib/firestoreService';
import { getLocalCover, resolveAssetUrl, toYoutubeEmbedUrl } from '../lib/mediaUtils';
import { isApkProject, ProjectFeedback, ProjectItem } from '../types';
import { BlueprintFallbackCover } from './StudioIllustrations';

interface ProjectModalProps {
  project: ProjectItem | null;
  user: User | null;
  isAdmin: boolean;
  isStarred: boolean;
  isLiveDb: boolean;
  displayRating?: number;
  ratingVotes?: number;
  onClose: () => void;
  onPrimaryAction: (project: ProjectItem) => void;
  onPlayEmbedded: (project: ProjectItem) => void;
  onToggleStar: (project: ProjectItem) => void;
  onOpenQr: (project: ProjectItem) => void;
  onEdit: (project: ProjectItem) => void;
  onDelete: (project: ProjectItem) => void;
  onRequireLogin: () => void;
  onFeedbackChange?: () => void;
  onToast: (msg: string) => void;
}

export function ProjectModal({
  project,
  user,
  isAdmin,
  isStarred,
  isLiveDb,
  displayRating,
  ratingVotes,
  onClose,
  onPrimaryAction,
  onPlayEmbedded,
  onToggleStar,
  onOpenQr,
  onEdit,
  onDelete,
  onRequireLogin,
  onFeedbackChange,
  onToast,
}: ProjectModalProps) {
  const [reviews, setReviews] = useState<ProjectFeedback[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [ratingVal, setRatingVal] = useState(5);
  const [sending, setSending] = useState(false);
  const [activeMedia, setActiveMedia] = useState<'image' | 'video'>('image');
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [copiedShare, setCopiedShare] = useState(false);

  const localCover = project ? getLocalCover(project.id) : null;

  const gallery = useMemo(() => {
    if (!project) return [];
    const urls = [
      localCover || '',
      resolveAssetUrl(project.heroUrl || ''),
      ...(project.screenshots || []).map((s) => resolveAssetUrl(s)),
      resolveAssetUrl(project.coverUrl || ''),
    ].filter(Boolean);
    return Array.from(new Set(urls));
  }, [project, localCover]);

  const embedVideoUrl = useMemo(() => {
    if (!project?.videoUrl) return null;
    return toYoutubeEmbedUrl(project.videoUrl);
  }, [project?.videoUrl]);

  useEffect(() => {
    setActiveImageIdx(0);
    setActiveMedia('image');
  }, [project?.id]);

  useEffect(() => {
    if (!project || !isLiveDb) {
      setReviews([]);
      return;
    }
    let active = true;
    setLoadingReviews(true);
    fetchProjectFeedback(project.id)
      .then((list) => {
        if (active) setReviews(list);
      })
      .catch(() => {
        if (active) setReviews([]);
      })
      .finally(() => {
        if (active) setLoadingReviews(false);
      });
    return () => {
      active = false;
    };
  }, [project, isLiveDb]);

  if (!project) return null;

  const isApk = isApkProject(project);
  const currentImg = gallery[activeImageIdx] || gallery[0] || '';
  const liveCount = reviews.length;
  const effectiveRating =
    liveCount > 0
      ? Math.round((reviews.reduce((sum, r) => sum + r.rating, 0) / liveCount) * 10) / 10
      : (displayRating ?? project.rating);
  const effectiveVotes = liveCount > 0 ? liveCount : (ratingVotes ?? 0);
  const shareUrl =
    project.downloadUrl ||
    project.playUrl ||
    (typeof window !== 'undefined' ? `${window.location.origin}/#${project.id}` : '');
  const shareText = `Mira ${project.title} (${project.version}) en JHV STUDIO`;

  const handleCopyShare = async () => {
    try {
      await navigator.clipboard.writeText(`${shareText} — ${shareUrl}`);
      setCopiedShare(true);
      onToast('Enlace para compartir copiado');
      window.setTimeout(() => setCopiedShare(false), 1800);
    } catch {
      onToast('No se pudo copiar el enlace');
    }
  };

  const handleReviewSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireLogin();
      return;
    }
    if (!isLiveDb || commentText.trim().length < 2) return;
    setSending(true);
    try {
      const created = await addProjectFeedback(
        project.id,
        user.uid,
        user.displayName || 'Usuario',
        ratingVal,
        commentText
      );
      setReviews((prev) => [created, ...prev]);
      setCommentText('');
      setRatingVal(5);
      onFeedbackChange?.();
    } finally {
      setSending(false);
    }
  };

  const handleDeleteReview = async (id: string) => {
    await deleteProjectFeedback(id);
    setReviews((prev) => prev.filter((r) => r.id !== id));
    onFeedbackChange?.();
  };

  const history = project.releaseHistory || [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-5 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={project.title}
    >
      <div
        className="w-full max-w-3xl my-auto rounded-2xl bg-white dark:bg-[#151E32] border border-[#E7E2D7] dark:border-[#24324F] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top media showcase (Gallery + optional YouTube trailer) */}
        <div className="relative h-56 sm:h-72 bg-[#0B1220]">
          {activeMedia === 'video' && embedVideoUrl ? (
            <iframe
              src={embedVideoUrl}
              title={`Tráiler de ${project.title}`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="w-full h-full border-0"
            />
          ) : currentImg ? (
            <img
              src={currentImg}
              alt={project.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <BlueprintFallbackCover title={project.title} />
          )}

          {activeMedia === 'image' && (
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B1220] via-[#0B1220]/35 to-transparent pointer-events-none" />
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="absolute top-3.5 right-3.5 w-9 h-9 rounded-full bg-black/55 hover:bg-black/80 text-white flex items-center justify-center transition-colors cursor-pointer z-10"
          >
            <X className="w-4.5 h-4.5" />
          </button>

          {activeMedia === 'image' && (
            <div className="absolute bottom-4 left-5 right-5 flex flex-wrap items-end justify-between gap-3 pointer-events-none">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#FBD14B]">
                  {project.category} · {project.version}
                </p>
                <h2 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold text-white leading-tight drop-shadow">
                  {project.title}
                </h2>
              </div>
              <div className="flex items-center gap-2 text-xs font-mono tabular-nums text-white/95">
                <span>{project.sizeMb} MB</span>
                <span>·</span>
                {effectiveRating > 0 ? (
                  <span className="inline-flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 fill-[#FBD14B] text-[#FBD14B]" />
                    {effectiveRating.toFixed(1)}
                    {effectiveVotes > 0 && (
                      <span className="opacity-80">({effectiveVotes})</span>
                    )}
                  </span>
                ) : (
                  <span className="opacity-85">Sin valoraciones</span>
                )}
                <span>·</span>
                <span>{project.downloads.toLocaleString('es-ES')} descargas</span>
              </div>
            </div>
          )}
        </div>

        {/* Gallery thumbnail strip */}
        {(gallery.length > 1 || embedVideoUrl) && (
          <div className="px-5 py-2.5 bg-[#FAF8F4] dark:bg-[#101829] border-b border-[#EFECE4] dark:border-[#24324F] flex items-center gap-2 overflow-x-auto">
            {gallery.map((url, idx) => (
              <button
                key={`${url}-${idx}`}
                type="button"
                onClick={() => {
                  setActiveMedia('image');
                  setActiveImageIdx(idx);
                }}
                aria-label={`Ver captura ${idx + 1}`}
                className={`relative w-16 h-11 rounded-lg overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                  activeMedia === 'image' && activeImageIdx === idx
                    ? 'border-[#F05A4B] ring-2 ring-[#F05A4B]/25'
                    : 'border-transparent opacity-75 hover:opacity-100'
                }`}
              >
                <img
                  src={url}
                  alt={`Captura ${idx + 1}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </button>
            ))}
            {embedVideoUrl && (
              <button
                type="button"
                onClick={() => setActiveMedia('video')}
                className={`inline-flex items-center gap-1.5 h-11 px-3 rounded-lg shrink-0 border-2 text-xs font-bold transition-all cursor-pointer ${
                  activeMedia === 'video'
                    ? 'border-[#F05A4B] bg-[#F05A4B]/12 text-[#F05A4B]'
                    : 'border-[#DDD7C9] dark:border-[#2A3A5A] bg-white dark:bg-[#151E32] text-[#172133] dark:text-white'
                }`}
              >
                <Video className="w-3.5 h-3.5" />
                <span>Tráiler</span>
              </button>
            )}
            <span className="ml-auto inline-flex items-center gap-1 text-[11px] font-medium text-[#6B768B] dark:text-[#8E9DB5] shrink-0">
              <ImageIcon className="w-3.5 h-3.5" />
              {gallery.length}
            </span>
          </div>
        )}

        {/* Body */}
        <div className="p-5 sm:p-6 max-h-[54vh] overflow-y-auto space-y-5">
          {/* Primary action bar */}
          <div className="flex flex-wrap items-center gap-2">
            {isApk ? (
              <button
                type="button"
                onClick={() => onPrimaryAction(project)}
                className="inline-flex items-center gap-2 rounded-xl bg-[#316BFF] hover:bg-[#2356D8] text-white text-sm font-bold px-5 py-2.5 transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>{project.actionLabel}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onPlayEmbedded(project);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-[#F05A4B] hover:bg-[#DF493A] text-white text-sm font-bold px-5 py-2.5 transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Jugar aquí</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onToggleStar(project)}
              className={`inline-flex items-center gap-1.5 rounded-xl border text-xs font-bold px-3.5 py-2.5 transition-colors cursor-pointer ${
                isStarred
                  ? 'border-[#F05A4B] bg-[#F05A4B]/10 text-[#E04334]'
                  : 'border-[#DDD7C9] dark:border-[#2A3A5A] bg-[#FAF8F4] dark:bg-[#1C2842] text-[#172133] dark:text-white hover:bg-[#EFECE3] dark:hover:bg-[#243456]'
              }`}
            >
              <Heart className={`w-4 h-4 ${isStarred ? 'fill-current' : ''}`} />
              <span>{project.starsCount}</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenQr(project)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDD7C9] dark:border-[#2A3A5A] bg-[#FAF8F4] dark:bg-[#1C2842] hover:bg-[#EFECE3] dark:hover:bg-[#243456] text-[#172133] dark:text-white text-xs font-semibold px-3 py-2.5 transition-colors cursor-pointer"
            >
              <QrCode className="w-4 h-4" />
              <span>QR</span>
            </button>

            <button
              type="button"
              onClick={handleCopyShare}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDD7C9] dark:border-[#2A3A5A] bg-[#FAF8F4] dark:bg-[#1C2842] hover:bg-[#EFECE3] dark:hover:bg-[#243456] text-[#172133] dark:text-white text-xs font-semibold px-3 py-2.5 transition-colors cursor-pointer"
            >
              {copiedShare ? (
                <Check className="w-4 h-4 text-[#1F9E74]" />
              ) : (
                <Share2 className="w-4 h-4" />
              )}
              <span>{copiedShare ? 'Copiado' : 'Compartir'}</span>
            </button>

            {isAdmin && (
              <div className="ml-auto flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onEdit(project)}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#316BFF]/30 bg-[#316BFF]/8 hover:bg-[#316BFF]/16 text-[#316BFF] text-xs font-bold px-3 py-2.5 cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Editar</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(project)}
                  className="inline-flex items-center gap-1 rounded-xl border border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-950/70 text-red-700 dark:text-red-300 text-xs font-bold px-3 py-2.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Eliminar</span>
                </button>
              </div>
            )}
          </div>

          {/* Description & metadata */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="md:col-span-2 space-y-3">
              <h3 className="font-display text-sm font-bold text-[#172133] dark:text-white">
                Acerca de este proyecto
              </h3>
              <p className="text-sm leading-relaxed text-[#4C576B] dark:text-[#B4C1D6]">
                {project.description}
              </p>

              {/* Share links */}
              <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-semibold">
                <span className="text-[#6B768B] dark:text-[#8E9DB5]">Difundir:</span>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#177E5B] hover:underline"
                >
                  WhatsApp
                </a>
                <span className="text-[#C6CCD8]">·</span>
                <a
                  href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#1E3A6D] dark:text-[#93C5FD] hover:underline"
                >
                  X / Twitter
                </a>
                <span className="text-[#C6CCD8]">·</span>
                <a
                  href={`https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#2563EB] dark:text-[#7EB2FF] hover:underline"
                >
                  Telegram
                </a>
              </div>
            </div>

            <div className="space-y-2.5 text-xs border-t md:border-t-0 md:border-l border-[#EFECE4] dark:border-[#24324F] pt-3 md:pt-0 md:pl-5">
              <div>
                <span className="text-[#6B768B] dark:text-[#8E9DB5]">Plataformas</span>
                <p className="mt-0.5 font-semibold text-[#172133] dark:text-white">
                  {project.platforms.join(' · ')}
                </p>
              </div>
              <div>
                <span className="text-[#6B768B] dark:text-[#8E9DB5]">Formato principal</span>
                <p className="mt-0.5 font-semibold text-[#172133] dark:text-white">
                  {isApk ? 'Android APK (Móvil)' : 'Web / HTML5'}
                </p>
              </div>
              <div>
                <span className="text-[#6B768B] dark:text-[#8E9DB5]">Estado</span>
                <p className="mt-0.5 font-semibold text-[#172133] dark:text-white">
                  {project.buildStatus === 'passing'
                    ? 'Build verificada'
                    : project.buildStatus === 'building'
                      ? 'En compilación'
                      : 'Borrador privado'}
                </p>
              </div>
            </div>
          </div>

          {/* Version History Timeline */}
          {(history.length > 0 || project.changelog) && (
            <div className="pt-4 border-t border-[#EFECE4] dark:border-[#24324F] space-y-2.5">
              <div className="flex items-center gap-2 text-[#172133] dark:text-white">
                <History className="w-4 h-4 text-[#1E3A6D] dark:text-[#93C5FD]" />
                <h3 className="font-display text-sm font-bold">
                  Historial de versiones
                </h3>
              </div>
              {history.length > 0 ? (
                <ul className="space-y-2">
                  {history.map((entry, idx) => (
                    <li
                      key={`${entry.version}-${idx}`}
                      className="rounded-xl bg-[#FAF8F4] dark:bg-[#101829] px-3.5 py-2.5 flex flex-wrap items-start justify-between gap-2"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-mono font-bold text-[#1E3A6D] dark:text-[#FBD14B]">
                            {entry.version}
                          </span>
                          {entry.date && (
                            <span className="text-[#6B768B] dark:text-[#8E9DB5] font-mono">
                              {entry.date}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-[#4C576B] dark:text-[#B4C1D6]">
                          {entry.notes}
                        </p>
                      </div>
                      {entry.url && (
                        <a
                          href={entry.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-[#316BFF] hover:underline shrink-0"
                        >
                          <Download className="w-3 h-3" />
                          <span>Descargar</span>
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs leading-relaxed text-[#4C576B] dark:text-[#B4C1D6]">
                  <strong>{project.version}:</strong> {project.changelog}
                </p>
              )}
            </div>
          )}

          {/* Community feedback section */}
          {isLiveDb && (
            <div className="pt-4 border-t border-[#EFECE4] dark:border-[#24324F] space-y-3">
              <h3 className="font-display text-sm font-bold text-[#172133] dark:text-white">
                Comentarios y valoraciones
              </h3>

              <form onSubmit={handleReviewSubmit} className="flex flex-col sm:flex-row gap-2">
                <select
                  value={ratingVal}
                  onChange={(e) => setRatingVal(Number(e.target.value))}
                  aria-label="Calificación"
                  className="rounded-xl border border-[#DDD7C9] dark:border-[#2A3A5A] bg-[#FAF8F4] dark:bg-[#101829] px-3 py-2 text-xs font-semibold text-[#172133] dark:text-white"
                >
                  <option value={5}>5 ★</option>
                  <option value={4}>4 ★</option>
                  <option value={3}>3 ★</option>
                  <option value={2}>2 ★</option>
                  <option value={1}>1 ★</option>
                </select>
                <input
                  type="text"
                  maxLength={500}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder={
                    user
                      ? 'Escribe una opinión sobre este juego o app...'
                      : 'Inicia sesión para dejar tu comentario'
                  }
                  className="flex-1 rounded-xl border border-[#DDD7C9] dark:border-[#2A3A5A] bg-[#FAF8F4] dark:bg-[#101829] px-3 py-2 text-xs text-[#172133] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#316BFF]/40"
                />
                <button
                  type="submit"
                  disabled={sending}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1E3A6D] hover:bg-[#152B52] text-white text-xs font-bold px-4 py-2 transition-colors cursor-pointer disabled:opacity-60"
                >
                  {sending ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                  <span>Enviar</span>
                </button>
              </form>

              {loadingReviews ? (
                <p className="text-xs text-[#6B768B]">Cargando comentarios...</p>
              ) : reviews.length === 0 ? (
                <p className="text-xs text-[#6B768B] dark:text-[#8E9DB5]">
                  Aún no hay comentarios. ¡Sé el primero en opinar!
                </p>
              ) : (
                <ul className="space-y-2">
                  {reviews.map((rev) => (
                    <li
                      key={rev.id}
                      className="rounded-xl bg-[#FAF8F4] dark:bg-[#101829] px-3.5 py-2.5 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-bold text-[#172133] dark:text-white">
                            {rev.authorName}
                          </span>
                          <span className="text-[#F5A623] font-mono">
                            {'★'.repeat(rev.rating)}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#4C576B] dark:text-[#B4C1D6] break-words">
                          {rev.comment}
                        </p>
                      </div>
                      {(isAdmin || user?.uid === rev.authorId) && (
                        <button
                          type="button"
                          onClick={() => handleDeleteReview(rev.id)}
                          aria-label="Eliminar comentario"
                          className="text-[#8A94A6] hover:text-red-600 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
