import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  ArrowUpDown,
  Box,
  CheckCircle2,
  CloudUpload,
  Code2,
  Compass,
  Gamepad2,
  Globe,
  LogIn,
  LogOut,
  MessageSquareWarning,
  Moon,
  Plus,
  Search,
  Smartphone,
  Sun,
  Waves,
  X,
} from 'lucide-react';
import {
  ADMIN_EMAIL,
  auth,
  googleProvider,
  testConnection,
} from './lib/firebase';
import {
  createProject,
  fetchAllFeedbackSummary,
  fetchProjects,
  fetchStudioConfig,
  fetchUserStars,
  incrementProjectDownload,
  ProjectFormInput,
  RatingSummary,
  removeProject,
  resetAllMetrics,
  saveStudioConfig,
  seedInitialCatalog,
  toggleProjectStar,
  updateProject,
} from './lib/firestoreService';
import { removeLocalCover } from './lib/mediaUtils';
import { DEFAULT_PROJECTS, DEFAULT_STUDIO_CONFIG } from './data/seedProjects';
import {
  CATEGORIES,
  isApkProject,
  PlatformFilter,
  ProjectCategory,
  ProjectItem,
  SortOption,
  StudioProfile,
} from './types';
import { FeaturedCarousel } from './components/FeaturedCarousel';
import { ProjectCard } from './components/ProjectCard';
import { RatingLeaderboard } from './components/RatingLeaderboard';
import { Sidebar } from './components/Sidebar';
import { QrModal } from './components/QrModal';
import { ProjectModal } from './components/ProjectModal';
import { UploadProjectModal } from './components/UploadProjectModal';
import { EditProfileModal } from './components/EditProfileModal';
import { WebPlayerModal } from './components/WebPlayerModal';
import { ContactModal } from './components/ContactModal';
import { DeskDeveloperIllustration } from './components/StudioIllustrations';

const CATEGORY_ICONS: Record<'All' | ProjectCategory, typeof Gamepad2> = {
  All: Compass,
  '4x4 Racing': Gamepad2,
  'Water Skate': Waves,
  '3D Simulators': Box,
  'Android APK': Smartphone,
  HTML5: Code2,
};

export default function App() {
  const [dark, setDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem('jhv_theme') === 'dark';
    } catch {
      return false;
    }
  });

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  const [projects, setProjects] = useState<ProjectItem[]>(DEFAULT_PROJECTS);
  const [studioProfile, setStudioProfile] = useState<StudioProfile>(DEFAULT_STUDIO_CONFIG);
  const [isLiveDb, setIsLiveDb] = useState(false);
  const [hasConfigInDb, setHasConfigInDb] = useState(false);
  const [starredIds, setStarredIds] = useState<Set<string>>(new Set());
  const [ratingSummaries, setRatingSummaries] = useState<Record<string, RatingSummary>>({});
  const [seeding, setSeeding] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<'All' | ProjectCategory>('All');
  const [platformFilter, setPlatformFilter] = useState<PlatformFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('featured');

  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [playerProject, setPlayerProject] = useState<ProjectItem | null>(null);
  const [qrProject, setQrProject] = useState<ProjectItem | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectItem | null>(null);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [loginPromptOpen, setLoginPromptOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const isAdmin = Boolean(
    user && user.emailVerified && user.email?.toLowerCase() === ADMIN_EMAIL
  );

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3200);
  }, []);

  // Theme sync
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    try {
      localStorage.setItem('jhv_theme', dark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [dark]);

  // Test Firestore connection + Auth state
  useEffect(() => {
    testConnection();
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Load live rating summaries from feedback docs
  const refreshRatingSummaries = useCallback(async () => {
    try {
      const summary = await fetchAllFeedbackSummary();
      setRatingSummaries(summary);
    } catch {
      setRatingSummaries({});
    }
  }, []);

  // Load catalog from Firestore once auth state is ready
  const loadCatalog = useCallback(async (includeDrafts: boolean) => {
    try {
      const [dbProjects, dbConfig] = await Promise.all([
        fetchProjects(includeDrafts),
        fetchStudioConfig(),
      ]);
      if (dbProjects.length > 0) {
        setProjects(dbProjects);
        setIsLiveDb(true);
        refreshRatingSummaries();
      } else {
        setProjects(DEFAULT_PROJECTS);
        setIsLiveDb(false);
        setRatingSummaries({});
      }
      if (dbConfig) {
        setStudioProfile(dbConfig);
        setHasConfigInDb(true);
      } else {
        setHasConfigInDb(false);
      }
    } catch {
      setProjects(DEFAULT_PROJECTS);
      setIsLiveDb(false);
      setRatingSummaries({});
    }
  }, [refreshRatingSummaries]);

  useEffect(() => {
    if (!authReady) return;
    loadCatalog(isAdmin);
  }, [authReady, isAdmin, loadCatalog]);

  // Load user stars
  useEffect(() => {
    if (!authReady || !user || !isLiveDb) {
      setStarredIds(new Set());
      return;
    }
    fetchUserStars(user.uid)
      .then((ids) => setStarredIds(ids))
      .catch(() => setStarredIds(new Set()));
  }, [authReady, user, isLiveDb]);

  // Filtered and sorted projects
  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matches = projects.filter((proj) => {
      const matchesCategory =
        activeCategory === 'All' ||
        proj.category === activeCategory ||
        proj.platforms.some((p) => p.toLowerCase() === activeCategory.toLowerCase());
      if (!matchesCategory) return false;

      const isApk = isApkProject(proj);
      if (platformFilter === 'apk' && !isApk) return false;
      if (platformFilter === 'web' && isApk) return false;

      if (!q) return true;
      return (
        proj.title.toLowerCase().includes(q) ||
        proj.subtitle.toLowerCase().includes(q) ||
        proj.category.toLowerCase().includes(q) ||
        proj.platforms.some((p) => p.toLowerCase().includes(q))
      );
    });

    const sorted = [...matches];
    if (sortBy === 'downloads') {
      sorted.sort((a, b) => b.downloads - a.downloads);
    } else if (sortBy === 'rating') {
      sorted.sort(
        (a, b) =>
          (ratingSummaries[b.id]?.average ?? b.rating) -
            (ratingSummaries[a.id]?.average ?? a.rating) ||
          b.starsCount - a.starsCount
      );
    } else if (sortBy === 'newest') {
      sorted.sort((a, b) => b.version.localeCompare(a.version));
    } else {
      sorted.sort((a, b) => Number(b.featured) - Number(a.featured) || b.downloads - a.downloads);
    }
    return sorted;
  }, [projects, activeCategory, platformFilter, searchQuery, sortBy, ratingSummaries]);

  // Auth actions
  const handleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      setLoginPromptOpen(false);
      showToast('Sesión iniciada con Google');
    } catch {
      showToast('No se pudo completar el inicio de sesión');
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    showToast('Sesión cerrada');
  };

  // Seed initial catalog into Firestore
  const handleSeedCatalog = async () => {
    if (!user || !isAdmin) return;
    setSeeding(true);
    try {
      await seedInitialCatalog(user.uid);
      await loadCatalog(true);
      showToast('Catálogo inicial guardado en Firebase');
    } catch {
      showToast('Error al inicializar el catálogo en Firebase');
    } finally {
      setSeeding(false);
    }
  };

  // Open Upload modal
  const handleOpenUpload = () => {
    if (!user) {
      setLoginPromptOpen(true);
      return;
    }
    if (!isAdmin) {
      showToast('Solo el administrador del estudio puede subir proyectos');
      return;
    }
    setEditingProject(null);
    setUploadOpen(true);
  };

  // Save new or edited project
  const handleSaveProject = async (data: ProjectFormInput, existingId?: string) => {
    if (!user || !isAdmin) {
      throw new Error('Debes iniciar sesión como administrador para guardar.');
    }

    if (!isLiveDb) {
      await seedInitialCatalog(user.uid);
      setIsLiveDb(true);
      setHasConfigInDb(true);
    }

    if (existingId) {
      await updateProject(existingId, data);
      await loadCatalog(true);
      if (selectedProject?.id === existingId) {
        setSelectedProject((prev) => (prev ? { ...prev, ...data } : null));
      }
      showToast('Proyecto actualizado correctamente');
    } else {
      await createProject(data, user.uid);
      await loadCatalog(true);
      showToast('¡Nuevo proyecto publicado en JHV STUDIO!');
    }
  };

  // Delete project
  const handleDeleteProject = async (project: ProjectItem) => {
    if (!isAdmin) return;
    removeLocalCover(project.id);
    if (!isLiveDb) {
      setProjects((prev) => prev.filter((p) => p.id !== project.id));
      setSelectedProject(null);
      showToast('Proyecto eliminado de la vista');
      return;
    }
    await removeProject(project.id);
    setProjects((prev) => prev.filter((p) => p.id !== project.id));
    setSelectedProject(null);
    showToast('Proyecto eliminado');
  };

  // Save studio profile
  const handleSaveProfile = async (
    updates: Omit<StudioProfile, 'id' | 'ownerId' | 'updatedAt'>
  ) => {
    if (!user || !isAdmin) return;
    await saveStudioConfig(updates, user.uid, hasConfigInDb);
    setStudioProfile((prev) => ({ ...prev, ...updates }));
    setHasConfigInDb(true);
    showToast('Perfil del estudio actualizado');
  };

  // Primary action (Download APK or launch embedded HTML5 player)
  const handlePrimaryAction = async (project: ProjectItem) => {
    const isApk = isApkProject(project);

    setProjects((prev) =>
      prev.map((p) => (p.id === project.id ? { ...p, downloads: p.downloads + 1 } : p))
    );
    if (selectedProject?.id === project.id) {
      setSelectedProject({ ...project, downloads: project.downloads + 1 });
    }
    if (isLiveDb && user?.emailVerified) {
      incrementProjectDownload(project).catch(() => {});
    }

    if (!isApk) {
      setPlayerProject(project);
      return;
    }

    const targetUrl = project.downloadUrl || project.playUrl;
    if (targetUrl) {
      const a = document.createElement('a');
      a.href = targetUrl;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.click();
      showToast(`Abriendo descarga de ${project.title}`);
    } else {
      setSelectedProject(project);
      showToast('Aún no se configuró un enlace de descarga APK');
    }
  };

  // Toggle Star
  const handleToggleStar = async (project: ProjectItem) => {
    if (!user) {
      setLoginPromptOpen(true);
      return;
    }
    if (!isLiveDb) {
      showToast('Primero publica el catálogo en Firebase para guardar estrellas');
      return;
    }
    const currentlyStarred = starredIds.has(project.id);
    const nextCount = Math.max(0, project.starsCount + (currentlyStarred ? -1 : 1));
    const nextSet = new Set(starredIds);
    if (currentlyStarred) nextSet.delete(project.id);
    else nextSet.add(project.id);

    setStarredIds(nextSet);
    setProjects((prev) =>
      prev.map((p) => (p.id === project.id ? { ...p, starsCount: nextCount } : p))
    );
    if (selectedProject?.id === project.id) {
      setSelectedProject({ ...project, starsCount: nextCount });
    }

    try {
      await toggleProjectStar(project, user.uid, currentlyStarred);
    } catch {
      setStarredIds(starredIds);
      setProjects((prev) =>
        prev.map((p) =>
          p.id === project.id ? { ...p, starsCount: project.starsCount } : p
        )
      );
      showToast('No se pudo actualizar la estrella');
    }
  };

  // Reset all project metrics to 0 (admin only)
  const handleResetMetrics = async () => {
    if (!isAdmin) return;
    try {
      if (isLiveDb) {
        await resetAllMetrics(projects, hasConfigInDb);
      }
      setProjects((prev) =>
        prev.map((p) => ({ ...p, downloads: 0, starsCount: 0, rating: 0 }))
      );
      setStudioProfile((prev) => ({ ...prev, weeklyDownloads: 0 }));
      setSelectedProject((prev) =>
        prev ? { ...prev, downloads: 0, starsCount: 0, rating: 0 } : null
      );
      showToast('Contadores reiniciados a 0');
    } catch {
      showToast('No se pudieron reiniciar los contadores');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F3EB] dark:bg-[#0D1321] text-[#172133] dark:text-[#EEF2F7] transition-colors">
      {/* Main Header */}
      <header className="sticky top-0 z-30 bg-[#FAF8F3]/95 dark:bg-[#101829]/95 backdrop-blur-md border-b border-[#E7E2D7] dark:border-[#1E2B45]">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 h-[74px] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                setActiveCategory('All');
                setPlatformFilter('all');
                setSearchQuery('');
              }}
              className="flex items-center gap-2.5 rounded-2xl bg-[#FBD14B] hover:bg-[#F7C72D] border border-[#E5B82E] px-3.5 py-2 shadow-[0_3px_0_#D8AB22] active:translate-y-[1px] transition-all cursor-pointer"
            >
              <span className="w-8 h-8 rounded-xl bg-[#172133] text-[#FBD14B] flex items-center justify-center">
                <Gamepad2 className="w-5 h-5" />
              </span>
              <span className="text-left leading-tight">
                <span className="block font-display text-[15px] font-extrabold tracking-tight text-[#172133] whitespace-nowrap">
                  {studioProfile.studioName}
                </span>
                <span className="block text-[10px] font-semibold text-[#3B3318] whitespace-nowrap">
                  {studioProfile.studioTagline}
                </span>
              </span>
            </button>
            <DeskDeveloperIllustration />
          </div>

          <div className="hidden md:flex flex-1 max-w-md relative">
            <Search className="w-4 h-4 text-[#7D879A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar juegos, simuladores, apps..."
              aria-label="Buscar juegos, simuladores, apps"
              className="w-full h-10 pl-10 pr-4 rounded-xl bg-white dark:bg-[#172238] border border-[#E1DCD0] dark:border-[#273654] text-sm text-[#172133] dark:text-white placeholder:text-[#8690A2] focus:outline-none focus:ring-2 focus:ring-[#316BFF]/35 shadow-[inset_0_1px_2px_rgba(0,0,0,0.03)]"
            />
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleOpenUpload}
              className="inline-flex items-center gap-1.5 h-10 rounded-xl bg-[#F05A4B] hover:bg-[#DF493A] text-white text-xs sm:text-sm font-bold px-3.5 sm:px-4 shadow-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Subir Juego / App</span>
              <span className="sm:hidden">Subir</span>
            </button>

            {user ? (
              <button
                type="button"
                onClick={handleSignOut}
                title={`Cerrar sesión (${user.email})`}
                className="inline-flex items-center gap-2 h-10 pl-1.5 pr-3 rounded-xl bg-white dark:bg-[#172238] border border-[#E1DCD0] dark:border-[#273654] hover:bg-[#F3F0E8] dark:hover:bg-[#1F2D4A] transition-colors cursor-pointer"
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'Usuario'}
                    referrerPolicy="no-referrer"
                    className="w-7 h-7 rounded-full object-cover"
                  />
                ) : (
                  <span className="w-7 h-7 rounded-full bg-[#FBD14B] text-[#172133] text-xs font-extrabold flex items-center justify-center">
                    {(user.displayName || 'U').slice(0, 1).toUpperCase()}
                  </span>
                )}
                <span className="hidden lg:block text-xs font-bold text-[#172133] dark:text-white max-w-[110px] truncate">
                  {user.displayName || studioProfile.developerName}
                </span>
                <LogOut className="w-3.5 h-3.5 text-[#6B768B]" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setLoginPromptOpen(true)}
                className="inline-flex items-center gap-1.5 h-10 px-3 rounded-xl bg-white dark:bg-[#172238] border border-[#E1DCD0] dark:border-[#273654] hover:bg-[#F3F0E8] dark:hover:bg-[#1F2D4A] text-xs font-bold text-[#172133] dark:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <LogIn className="w-4 h-4" />
                <span className="hidden sm:inline">Acceder</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setDark((prev) => !prev)}
              aria-label={dark ? 'Activar modo claro' : 'Activar modo oscuro'}
              className="w-10 h-10 rounded-xl bg-white dark:bg-[#172238] border border-[#E1DCD0] dark:border-[#273654] hover:bg-[#F3F0E8] dark:hover:bg-[#1F2D4A] text-[#1E3A6D] dark:text-[#FBD14B] flex items-center justify-center transition-colors cursor-pointer"
            >
              {dark ? <Sun className="w-4.5 h-4.5" /> : <Moon className="w-4.5 h-4.5" />}
            </button>
          </div>
        </div>

        {/* Mobile search */}
        <div className="md:hidden px-4 pb-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#7D879A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar juegos, simuladores, apps..."
              className="w-full h-10 pl-10 pr-4 rounded-xl bg-white dark:bg-[#172238] border border-[#E1DCD0] dark:border-[#273654] text-sm text-[#172133] dark:text-white"
            />
          </div>
        </div>

        {/* Quick Browse Navy Navigation Bar */}
        <nav
          aria-label="Exploración rápida por categoría"
          className="bg-[#1B3B6F] dark:bg-[#142B52] text-white"
        >
          <div className="max-w-[1380px] mx-auto px-4 sm:px-6 h-12 flex items-center gap-3 overflow-x-auto">
            <span className="text-xs font-semibold text-white/85 whitespace-nowrap shrink-0">
              Exploración rápida:
            </span>
            <div className="flex items-center gap-2 shrink-0">
              {CATEGORIES.map((cat) => {
                const Icon = CATEGORY_ICONS[cat.id];
                const active = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveCategory(cat.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-white text-[#1B3B6F] shadow-sm'
                        : 'bg-white/10 hover:bg-white/20 text-white/95'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1380px] w-full mx-auto px-4 sm:px-6 py-6">
        {isAdmin && !isLiveDb && (
          <div className="mb-5 rounded-2xl bg-[#1E3A6D]/8 dark:bg-[#1B2C4B] border border-[#1E3A6D]/20 dark:border-[#2C4470] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs sm:text-sm text-[#172133] dark:text-[#E5ECF7]">
              <CloudUpload className="w-4.5 h-4.5 text-[#316BFF] shrink-0" />
              <span>
                Tu base de datos Firebase está lista. Guarda este catálogo inicial para editar y subir nuevas apps desde cualquier dispositivo.
              </span>
            </div>
            <button
              type="button"
              disabled={seeding}
              onClick={handleSeedCatalog}
              className="rounded-xl bg-[#316BFF] hover:bg-[#2356D8] disabled:opacity-60 text-white text-xs font-bold px-4 py-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              {seeding ? 'Guardando...' : 'Publicar catálogo en la nube'}
            </button>
          </div>
        )}

        <div className="flex flex-col lg:flex-row items-start gap-6">
          {/* Left Primary Column */}
          <div className="flex-1 min-w-0 w-full space-y-6">
            <FeaturedCarousel
              projects={projects}
              onPrimaryAction={handlePrimaryAction}
              onInspect={setSelectedProject}
            />

            {/* Published Games & Simulators Grid */}
            <section aria-label="Mis juegos y simuladores publicados">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div className="flex flex-wrap items-baseline gap-2">
                  <div className="flex items-center gap-2">
                    <Gamepad2 className="w-5 h-5 text-[#F05A4B]" />
                    <h2 className="font-display text-xl font-extrabold text-[#172133] dark:text-white tracking-tight">
                      Mis Juegos y Simuladores Publicados
                    </h2>
                  </div>
                  <span className="text-xs font-semibold tabular-nums text-[#5C667A] dark:text-[#9BA8C0]">
                    ({filteredProjects.length}{' '}
                    {filteredProjects.length === 1 ? 'proyecto' : 'proyectos'})
                  </span>
                </div>

                {/* Quick Platform Toggle + Sort Controls */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <div
                    className="inline-flex items-center gap-0.5 p-1 rounded-xl bg-white dark:bg-[#151E32] border border-[#E7E2D7] dark:border-[#24324F]"
                    role="group"
                    aria-label="Filtrar por formato"
                  >
                    <button
                      type="button"
                      onClick={() => setPlatformFilter('all')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                        platformFilter === 'all'
                          ? 'bg-[#1B3B6F] text-white'
                          : 'text-[#5C667A] dark:text-[#9BA8C0] hover:text-[#172133] dark:hover:text-white'
                      }`}
                    >
                      Todos
                    </button>
                    <button
                      type="button"
                      onClick={() => setPlatformFilter('apk')}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                        platformFilter === 'apk'
                          ? 'bg-[#1B3B6F] text-white'
                          : 'text-[#5C667A] dark:text-[#9BA8C0] hover:text-[#172133] dark:hover:text-white'
                      }`}
                    >
                      <Smartphone className="w-3 h-3" />
                      <span>APK</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPlatformFilter('web')}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                        platformFilter === 'web'
                          ? 'bg-[#1B3B6F] text-white'
                          : 'text-[#5C667A] dark:text-[#9BA8C0] hover:text-[#172133] dark:hover:text-white'
                      }`}
                    >
                      <Globe className="w-3 h-3" />
                      <span>Web</span>
                    </button>
                  </div>

                  <label className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-xl bg-white dark:bg-[#151E32] border border-[#E7E2D7] dark:border-[#24324F] text-[11px] font-semibold text-[#4C576B] dark:text-[#A9B6CC]">
                    <ArrowUpDown className="w-3.5 h-3.5 text-[#5C667A]" />
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as SortOption)}
                      aria-label="Ordenar proyectos"
                      className="bg-transparent focus:outline-none cursor-pointer font-bold text-[#172133] dark:text-white"
                    >
                      <option value="featured" className="text-black">Destacados</option>
                      <option value="downloads" className="text-black">Más descargados</option>
                      <option value="rating" className="text-black">Mejor valorados</option>
                      <option value="newest" className="text-black">Versión reciente</option>
                    </select>
                  </label>
                </div>
              </div>

              {filteredProjects.length === 0 ? (
                <div className="rounded-2xl bg-white dark:bg-[#151E32] border border-[#E7E2D7] dark:border-[#24324F] p-10 text-center">
                  <p className="font-display text-base font-bold text-[#172133] dark:text-white">
                    No se encontraron proyectos
                  </p>
                  <p className="mt-1 text-xs text-[#5C667A] dark:text-[#9BA8C0]">
                    Prueba con otra categoría o limpia tu búsqueda.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveCategory('All');
                      setPlatformFilter('all');
                      setSearchQuery('');
                    }}
                    className="mt-4 rounded-xl bg-[#1E3A6D] text-white text-xs font-bold px-4 py-2 cursor-pointer"
                  >
                    Mostrar todos
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3.5">
                  {filteredProjects.map((project) => (
                    <ProjectCard
                      key={project.id}
                      project={project}
                      studioName={studioProfile.studioName}
                      displayRating={ratingSummaries[project.id]?.average ?? project.rating}
                      onInspect={setSelectedProject}
                      onPrimaryAction={handlePrimaryAction}
                      onOpenQr={setQrProject}
                    />
                  ))}
                </div>
              )}
            </section>

            {/* Live Rating Leaderboard for Games & Apps */}
            <RatingLeaderboard
              projects={projects}
              ratingSummaries={ratingSummaries}
              starredIds={starredIds}
              isAdmin={isAdmin}
              onInspect={setSelectedProject}
              onToggleStar={handleToggleStar}
              onResetMetrics={handleResetMetrics}
            />
          </div>

          {/* Right Sidebar Column */}
          <div className="w-full lg:w-[296px] xl:w-[316px] shrink-0">
            <Sidebar
              profile={studioProfile}
              projects={projects}
              isAdmin={isAdmin}
              onEditProfile={() => setEditProfileOpen(true)}
              onOpenContact={() => setContactOpen(true)}
              onCopyToast={showToast}
            />
          </div>
        </div>
      </main>

      {/* Clean Footer */}
      <footer className="mt-8 border-t border-[#E7E2D7] dark:border-[#1E2B45] bg-[#FAF8F3] dark:bg-[#101829]">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#5C667A] dark:text-[#9BA8C0]">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-lg bg-[#172133] dark:bg-[#FBD14B] text-[#FBD14B] dark:text-[#172133] flex items-center justify-center">
              <Gamepad2 className="w-4 h-4" />
            </span>
            <div>
              <p className="font-bold text-[#172133] dark:text-white leading-tight">
                {studioProfile.studioName} — {studioProfile.studioTagline}
              </p>
              <p className="text-[11px] leading-tight">
                Desarrollado por {studioProfile.developerName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setContactOpen(true)}
              className="inline-flex items-center gap-1.5 font-semibold text-[#1E3A6D] dark:text-[#93C5FD] hover:underline cursor-pointer"
            >
              <MessageSquareWarning className="w-3.5 h-3.5" />
              <span>Soporte y reportes</span>
            </button>
            <span className="tabular-nums">
              © {new Date().getFullYear()} {studioProfile.studioName}
            </span>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <ProjectModal
        project={selectedProject}
        user={user}
        isAdmin={isAdmin}
        isStarred={selectedProject ? starredIds.has(selectedProject.id) : false}
        isLiveDb={isLiveDb}
        displayRating={
          selectedProject
            ? (ratingSummaries[selectedProject.id]?.average ?? selectedProject.rating)
            : 0
        }
        ratingVotes={
          selectedProject ? (ratingSummaries[selectedProject.id]?.count ?? 0) : 0
        }
        onClose={() => setSelectedProject(null)}
        onPrimaryAction={handlePrimaryAction}
        onPlayEmbedded={(proj) => setPlayerProject(proj)}
        onToggleStar={handleToggleStar}
        onOpenQr={(proj) => setQrProject(proj)}
        onEdit={(proj) => {
          setSelectedProject(null);
          setEditingProject(proj);
          setUploadOpen(true);
        }}
        onDelete={handleDeleteProject}
        onRequireLogin={() => setLoginPromptOpen(true)}
        onFeedbackChange={refreshRatingSummaries}
        onToast={showToast}
      />

      <WebPlayerModal
        project={playerProject}
        onClose={() => setPlayerProject(null)}
        onOpenDetails={(proj) => setSelectedProject(proj)}
      />

      <UploadProjectModal
        open={uploadOpen}
        editingProject={editingProject}
        onClose={() => {
          setUploadOpen(false);
          setEditingProject(null);
        }}
        onSubmit={handleSaveProject}
      />

      <QrModal project={qrProject} onClose={() => setQrProject(null)} />

      <EditProfileModal
        open={editProfileOpen}
        profile={studioProfile}
        onClose={() => setEditProfileOpen(false)}
        onSave={handleSaveProfile}
      />

      <ContactModal
        open={contactOpen}
        user={user}
        isAdmin={isAdmin}
        projects={projects}
        onClose={() => setContactOpen(false)}
        onRequireLogin={() => setLoginPromptOpen(true)}
        onToast={showToast}
      />

      {/* Google Login Modal */}
      {loginPromptOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
          onClick={() => setLoginPromptOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Iniciar sesión"
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#151E32] border border-[#E7E2D7] dark:border-[#24324F] p-6 shadow-2xl text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLoginPromptOpen(false)}
              aria-label="Cerrar"
              className="float-right -mt-2 -mr-2 w-8 h-8 rounded-lg hover:bg-[#F1EEE7] dark:hover:bg-[#22304D] flex items-center justify-center text-[#5C667A] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="mx-auto w-12 h-12 rounded-2xl bg-[#FBD14B] text-[#172133] flex items-center justify-center clear-both">
              <Gamepad2 className="w-6 h-6" />
            </div>
            <h3 className="mt-4 font-display text-lg font-extrabold text-[#172133] dark:text-white">
              Accede a {studioProfile.studioName}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#5C667A] dark:text-[#9BA8C0]">
              Inicia sesión con tu cuenta de Google para subir y administrar juegos, dar estrellas, enviar reportes o dejar comentarios.
            </p>
            <button
              type="button"
              onClick={handleSignIn}
              className="mt-5 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1E3A6D] hover:bg-[#152B52] text-white text-sm font-bold py-3 px-4 transition-colors cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>Continuar con Google</span>
            </button>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 rounded-xl bg-[#172133] text-white text-xs font-semibold px-4 py-3 shadow-xl"
        >
          <CheckCircle2 className="w-4 h-4 text-[#34D19E] shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
