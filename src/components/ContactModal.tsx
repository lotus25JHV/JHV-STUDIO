import { FormEvent, useEffect, useState } from 'react';
import {
  Bug,
  CheckCircle2,
  Inbox,
  Lightbulb,
  Loader2,
  Mail,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  deleteBugReport,
  fetchBugReports,
  submitBugReport,
  updateBugReportStatus,
} from '../lib/firestoreService';
import { BugReport, BugReportKind, ProjectItem } from '../types';

interface ContactModalProps {
  open: boolean;
  user: User | null;
  isAdmin: boolean;
  projects: ProjectItem[];
  onClose: () => void;
  onRequireLogin: () => void;
  onToast: (msg: string) => void;
}

const KIND_LABELS: Record<BugReportKind, { label: string; icon: typeof Bug }> = {
  bug: { label: 'Reportar error', icon: Bug },
  suggestion: { label: 'Sugerencia', icon: Lightbulb },
  contact: { label: 'Contacto', icon: Mail },
};

export function ContactModal({
  open,
  user,
  isAdmin,
  projects,
  onClose,
  onRequireLogin,
  onToast,
}: ContactModalProps) {
  const [tab, setTab] = useState<'form' | 'inbox'>('form');
  const [kind, setKind] = useState<BugReportKind>('bug');
  const [projectId, setProjectId] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [reports, setReports] = useState<BugReport[]>([]);
  const [loadingReports, setLoadingReports] = useState(false);

  useEffect(() => {
    if (!open || !user) return;
    if (tab === 'inbox') {
      setLoadingReports(true);
      fetchBugReports(isAdmin, user.uid)
        .then((list) => setReports(list))
        .catch(() => setReports([]))
        .finally(() => setLoadingReports(false));
    }
  }, [open, tab, user, isAdmin]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireLogin();
      return;
    }
    if (message.trim().length < 5) {
      onToast('Escribe al menos 5 caracteres en tu mensaje.');
      return;
    }
    setSubmitting(true);
    try {
      const selectedProj = projects.find((p) => p.id === projectId);
      const created = await submitBugReport({
        authorId: user.uid,
        authorName: user.displayName || 'Usuario',
        projectId: selectedProj?.id || '',
        projectTitle: selectedProj?.title || 'General',
        kind,
        message,
      });
      setReports((prev) => [created, ...prev]);
      setMessage('');
      setProjectId('');
      onToast('¡Mensaje enviado correctamente!');
      setTab('inbox');
    } catch {
      onToast('No se pudo enviar tu mensaje. Inténtalo de nuevo.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleResolved = async (report: BugReport) => {
    const next = report.status === 'resolved' ? 'open' : 'resolved';
    await updateBugReportStatus(report.id, next);
    setReports((prev) =>
      prev.map((r) => (r.id === report.id ? { ...r, status: next } : r))
    );
  };

  const handleDelete = async (id: string) => {
    await deleteBugReport(id);
    setReports((prev) => prev.filter((r) => r.id !== id));
    onToast('Reporte eliminado');
  };

  const inputCls =
    'w-full rounded-xl border border-[#DDD7C9] dark:border-[#2A3A5A] bg-[#FAF8F4] dark:bg-[#101829] px-3 py-2.5 text-sm text-[#172133] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#316BFF]/40';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-5"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Contacto y reporte de errores"
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#151E32] border border-[#E7E2D7] dark:border-[#24324F] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#EFECE4] dark:border-[#24324F]">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#1E3A6D]/10 text-[#1E3A6D] dark:text-[#93C5FD] flex items-center justify-center">
              <Mail className="w-4.5 h-4.5" />
            </span>
            <div>
              <h2 className="font-display text-lg font-extrabold text-[#172133] dark:text-white">
                Soporte y Sugerencias
              </h2>
              <p className="text-xs text-[#5C667A] dark:text-[#9BA8C0]">
                Reporta un bug o envía ideas para JHV STUDIO.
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

        {/* Tabs */}
        <div className="px-6 pt-3 flex items-center gap-2 border-b border-[#EFECE4] dark:border-[#24324F]">
          <button
            type="button"
            onClick={() => setTab('form')}
            className={`pb-2.5 px-2 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
              tab === 'form'
                ? 'border-[#F05A4B] text-[#F05A4B]'
                : 'border-transparent text-[#5C667A] dark:text-[#9BA8C0] hover:text-[#172133] dark:hover:text-white'
            }`}
          >
            Nuevo mensaje
          </button>
          <button
            type="button"
            onClick={() => setTab('inbox')}
            className={`inline-flex items-center gap-1.5 pb-2.5 px-2 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
              tab === 'inbox'
                ? 'border-[#F05A4B] text-[#F05A4B]'
                : 'border-transparent text-[#5C667A] dark:text-[#9BA8C0] hover:text-[#172133] dark:hover:text-white'
            }`}
          >
            <Inbox className="w-3.5 h-3.5" />
            <span>{isAdmin ? 'Bandeja recibidos' : 'Mis envíos'}</span>
          </button>
        </div>

        {/* Content */}
        <div className="p-6 max-h-[65vh] overflow-y-auto">
          {tab === 'form' ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#3C4659] dark:text-[#C9D4E6] mb-1.5">
                  Tipo de mensaje
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(Object.keys(KIND_LABELS) as BugReportKind[]).map((k) => {
                    const { label, icon: Icon } = KIND_LABELS[k];
                    const active = kind === k;
                    return (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setKind(k)}
                        className={`inline-flex items-center justify-center gap-1.5 rounded-xl border py-2.5 px-2 text-xs font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#1E3A6D] border-[#1E3A6D] text-white'
                            : 'bg-[#FAF8F4] dark:bg-[#101829] border-[#DDD7C9] dark:border-[#2A3A5A] text-[#4C576B] dark:text-[#A9B6CC]'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3C4659] dark:text-[#C9D4E6] mb-1">
                  Proyecto relacionado
                </label>
                <select
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  className={inputCls}
                >
                  <option value="">General (todo el sitio)</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3C4659] dark:text-[#C9D4E6] mb-1">
                  Mensaje *
                </label>
                <textarea
                  rows={4}
                  required
                  minLength={5}
                  maxLength={1000}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe el error, en qué dispositivo ocurrió o qué mejora te gustaría ver..."
                  className={inputCls}
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl px-4 py-2 text-xs font-semibold text-[#5C667A] hover:bg-[#F1EEE7] dark:hover:bg-[#22304D] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#F05A4B] hover:bg-[#DF493A] text-white text-xs font-bold px-5 py-2.5 transition-colors cursor-pointer disabled:opacity-60"
                >
                  {submitting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                  <span>{user ? 'Enviar mensaje' : 'Iniciar sesión y enviar'}</span>
                </button>
              </div>
            </form>
          ) : !user ? (
            <div className="text-center py-8 space-y-3">
              <p className="text-sm text-[#5C667A] dark:text-[#9BA8C0]">
                Inicia sesión para consultar {isAdmin ? 'la bandeja de reportes' : 'tus mensajes enviados'}.
              </p>
              <button
                type="button"
                onClick={onRequireLogin}
                className="rounded-xl bg-[#1E3A6D] text-white text-xs font-bold px-4 py-2.5 cursor-pointer"
              >
                Continuar con Google
              </button>
            </div>
          ) : loadingReports ? (
            <p className="text-center text-xs text-[#6B768B] py-8">Cargando mensajes...</p>
          ) : reports.length === 0 ? (
            <p className="text-center text-xs text-[#6B768B] dark:text-[#8E9DB5] py-8">
              No hay mensajes registrados todavía.
            </p>
          ) : (
            <ul className="space-y-3">
              {reports.map((rep) => (
                <li
                  key={rep.id}
                  className="rounded-xl bg-[#FAF8F4] dark:bg-[#101829] border border-[#E7E2D7] dark:border-[#24324F] p-3.5 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-xs">
                      <span className="font-bold text-[#172133] dark:text-white">
                        {rep.authorName}
                      </span>
                      <span className="mx-1.5 text-[#9AA4B6]">·</span>
                      <span className="text-[#5C667A] dark:text-[#9BA8C0]">
                        {KIND_LABELS[rep.kind]?.label}
                      </span>
                      <span className="mx-1.5 text-[#9AA4B6]">·</span>
                      <span className="font-medium text-[#1E3A6D] dark:text-[#93C5FD]">
                        {rep.projectTitle}
                      </span>
                    </div>
                    <span
                      className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-md ${
                        rep.status === 'resolved'
                          ? 'bg-[#E5F7EF] text-[#177E5B] dark:bg-emerald-950/50 dark:text-emerald-300'
                          : 'bg-[#FEF3C7] text-[#92400E] dark:bg-amber-950/50 dark:text-amber-300'
                      }`}
                    >
                      {rep.status === 'resolved' ? 'Resuelto' : 'Abierto'}
                    </span>
                  </div>
                  <p className="text-xs text-[#3C4659] dark:text-[#C9D4E6] leading-relaxed break-words">
                    {rep.message}
                  </p>
                  {isAdmin && (
                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleToggleResolved(rep)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#177E5B] hover:underline cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{rep.status === 'resolved' ? 'Reabrir' : 'Marcar resuelto'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(rep.id)}
                        aria-label="Eliminar reporte"
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-600 hover:underline cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Eliminar</span>
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
