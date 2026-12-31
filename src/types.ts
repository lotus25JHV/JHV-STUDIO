export type ProjectCategory =
  | '4x4 Racing'
  | 'Water Skate'
  | '3D Simulators'
  | 'Android APK'
  | 'HTML5';

export type ActionType = 'download' | 'play' | 'sim';
export type BuildStatus = 'passing' | 'building' | 'draft';
export type CoverTheme = 'amber' | 'teal' | 'navy' | 'rose' | 'emerald' | 'slate';
export type SortOption = 'featured' | 'downloads' | 'rating' | 'newest';
export type PlatformFilter = 'all' | 'apk' | 'web';

export interface ReleaseNote {
  version: string;
  date: string;
  notes: string;
  url?: string;
}

export interface ProjectItem {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  category: ProjectCategory;
  platforms: string[];
  version: string;
  sizeMb: number;
  rating: number;
  downloads: number;
  starsCount: number;
  ageRating: string;
  actionType: ActionType;
  actionLabel: string;
  coverUrl: string;
  heroUrl: string;
  downloadUrl: string;
  playUrl: string;
  videoUrl?: string;
  screenshots?: string[];
  releaseHistory?: ReleaseNote[];
  changelog: string;
  featured: boolean;
  buildStatus: BuildStatus;
  coverTheme: CoverTheme;
  ownerId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StudioProfile {
  id: string;
  studioName: string;
  studioTagline: string;
  developerName: string;
  roleLabel: string;
  skills: string[];
  githubUrl: string;
  twitterUrl: string;
  portfolioUrl: string;
  installBaseUrl: string;
  storageLimitGb: number;
  weeklyDownloads: number;
  ownerId: string;
  updatedAt?: unknown;
}

export interface ProjectFeedback {
  id: string;
  projectId: string;
  authorId: string;
  authorName: string;
  rating: number;
  comment: string;
  createdAt?: unknown;
}

export type BugReportKind = 'bug' | 'suggestion' | 'contact';

export interface BugReport {
  id: string;
  authorId: string;
  authorName: string;
  projectId: string;
  projectTitle: string;
  kind: BugReportKind;
  message: string;
  status: 'open' | 'resolved';
  createdAt?: unknown;
}

export const CATEGORIES: { id: 'All' | ProjectCategory; label: string }[] = [
  { id: 'All', label: 'Todos' },
  { id: '4x4 Racing', label: '4x4 Racing' },
  { id: 'Water Skate', label: 'Water Skate' },
  { id: '3D Simulators', label: 'Simuladores 3D' },
  { id: 'Android APK', label: 'Android APK' },
  { id: 'HTML5', label: 'HTML5' },
];

export const SAFE_URL_REGEX = /^($|https?:\/\/.*|\/src\/assets\/.*|\/assets\/.*)/;
export const ID_REGEX = /^[a-zA-Z0-9_-]+$/;

export function isApkProject(project: ProjectItem): boolean {
  return (
    project.actionType === 'download' ||
    (project.category === 'Android APK' && project.actionType !== 'play')
  );
}
