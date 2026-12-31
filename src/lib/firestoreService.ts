import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';
import {
  DEFAULT_PROJECTS,
  DEFAULT_STUDIO_CONFIG,
} from '../data/seedProjects';
import {
  BugReport,
  BugReportKind,
  ProjectFeedback,
  ProjectItem,
  ReleaseNote,
  SAFE_URL_REGEX,
  StudioProfile,
} from '../types';

const PROJECTS_COL = 'projects';
const STUDIO_COL = 'studioConfig';
const STARS_COL = 'projectStars';
const FEEDBACK_COL = 'projectFeedback';
const REPORTS_COL = 'bugReports';

function sanitizeUrl(value: string, maxLen = 1000): string {
  const trimmed = value.trim().slice(0, maxLen);
  if (!trimmed) return '';
  return SAFE_URL_REGEX.test(trimmed) ? trimmed : '';
}

function slugifyId(text: string): string {
  const cleaned = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return cleaned || `app-${Date.now()}`;
}

export async function fetchProjects(includeDrafts: boolean): Promise<ProjectItem[]> {
  try {
    const q = includeDrafts
      ? query(collection(db, PROJECTS_COL), limit(50))
      : query(
          collection(db, PROJECTS_COL),
          where('buildStatus', '!=', 'draft'),
          limit(50)
        );
    const snap = await getDocs(q);
    const items: ProjectItem[] = [];
    snap.forEach((docSnap) => {
      items.push(docSnap.data() as ProjectItem);
    });
    return items.sort((a, b) => Number(b.featured) - Number(a.featured) || b.downloads - a.downloads);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, PROJECTS_COL);
  }
}

export async function fetchStudioConfig(): Promise<StudioProfile | null> {
  try {
    const q = query(
      collection(db, STUDIO_COL),
      where('id', '==', 'main'),
      limit(1)
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;
    return snap.docs[0].data() as StudioProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, STUDIO_COL);
  }
}

export async function fetchUserStars(uid: string): Promise<Set<string>> {
  try {
    const q = query(
      collection(db, STARS_COL),
      where('userId', '==', uid),
      limit(100)
    );
    const snap = await getDocs(q);
    const ids = new Set<string>();
    snap.forEach((docSnap) => {
      const data = docSnap.data() as { projectId?: string };
      if (data.projectId) ids.add(data.projectId);
    });
    return ids;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, STARS_COL);
  }
}

export async function seedInitialCatalog(ownerUid: string): Promise<void> {
  try {
    const batch = writeBatch(db);
    DEFAULT_PROJECTS.forEach((proj) => {
      const ref = doc(db, PROJECTS_COL, proj.id);
      batch.set(ref, {
        ...proj,
        ownerId: ownerUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    const configRef = doc(db, STUDIO_COL, 'main');
    batch.set(configRef, {
      ...DEFAULT_STUDIO_CONFIG,
      ownerId: ownerUid,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, PROJECTS_COL);
  }
}

export interface ProjectFormInput {
  id?: string;
  title: string;
  subtitle: string;
  description: string;
  category: ProjectItem['category'];
  platforms: string[];
  version: string;
  sizeMb: number;
  rating: number;
  ageRating: string;
  actionType: ProjectItem['actionType'];
  actionLabel: string;
  coverUrl: string;
  heroUrl: string;
  downloadUrl: string;
  playUrl: string;
  videoUrl: string;
  screenshots: string[];
  releaseHistory: ReleaseNote[];
  changelog: string;
  featured: boolean;
  buildStatus: ProjectItem['buildStatus'];
  coverTheme: ProjectItem['coverTheme'];
}

function sanitizeScreenshots(list: string[]): string[] {
  return list
    .map((u) => sanitizeUrl(u))
    .filter(Boolean)
    .slice(0, 6);
}

function sanitizeHistory(list: ReleaseNote[]): ReleaseNote[] {
  return list
    .filter((item) => item.version.trim() && item.notes.trim())
    .slice(0, 8)
    .map((item) => ({
      version: item.version.trim().slice(0, 20),
      date: item.date.trim().slice(0, 20),
      notes: item.notes.trim().slice(0, 300),
      url: item.url ? sanitizeUrl(item.url, 500) : '',
    }));
}

export async function createProject(
  input: ProjectFormInput,
  ownerUid: string
): Promise<ProjectItem> {
  const rawId = input.id ? slugifyId(input.id) : `${slugifyId(input.title)}-${Math.random().toString(36).slice(2, 6)}`;
  const path = `${PROJECTS_COL}/${rawId}`;
  const cleanPlatforms = input.platforms
    .map((p) => p.trim().slice(0, 30))
    .filter(Boolean)
    .slice(0, 6);

  const payload = {
    id: rawId,
    title: input.title.trim().slice(0, 80),
    subtitle: input.subtitle.trim().slice(0, 220),
    description: input.description.trim().slice(0, 2000),
    category: input.category,
    platforms: cleanPlatforms.length > 0 ? cleanPlatforms : ['Android APK'],
    version: input.version.trim().slice(0, 20) || 'v1.0',
    sizeMb: Math.max(0, Math.min(50000, Number(input.sizeMb) || 0)),
    rating: Math.max(0, Math.min(5, Number(input.rating) || 0)),
    downloads: 0,
    starsCount: 0,
    ageRating: input.ageRating.trim().slice(0, 8) || '3',
    actionType: input.actionType,
    actionLabel: input.actionLabel.trim().slice(0, 30) || 'Descargar APK',
    coverUrl: sanitizeUrl(input.coverUrl),
    heroUrl: sanitizeUrl(input.heroUrl),
    downloadUrl: sanitizeUrl(input.downloadUrl),
    playUrl: sanitizeUrl(input.playUrl),
    videoUrl: sanitizeUrl(input.videoUrl, 500),
    screenshots: sanitizeScreenshots(input.screenshots),
    releaseHistory: sanitizeHistory(input.releaseHistory),
    changelog: input.changelog.trim().slice(0, 1000),
    featured: Boolean(input.featured),
    buildStatus: input.buildStatus,
    coverTheme: input.coverTheme,
    ownerId: ownerUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, PROJECTS_COL, rawId), payload);
    return {
      ...payload,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateProject(
  projectId: string,
  input: ProjectFormInput
): Promise<Partial<ProjectItem>> {
  const path = `${PROJECTS_COL}/${projectId}`;
  const cleanPlatforms = input.platforms
    .map((p) => p.trim().slice(0, 30))
    .filter(Boolean)
    .slice(0, 6);

  const updates = {
    title: input.title.trim().slice(0, 80),
    subtitle: input.subtitle.trim().slice(0, 220),
    description: input.description.trim().slice(0, 2000),
    category: input.category,
    platforms: cleanPlatforms.length > 0 ? cleanPlatforms : ['Android APK'],
    version: input.version.trim().slice(0, 20) || 'v1.0',
    sizeMb: Math.max(0, Math.min(50000, Number(input.sizeMb) || 0)),
    rating: Math.max(0, Math.min(5, Number(input.rating) || 0)),
    ageRating: input.ageRating.trim().slice(0, 8) || '3',
    actionType: input.actionType,
    actionLabel: input.actionLabel.trim().slice(0, 30) || 'Descargar APK',
    coverUrl: sanitizeUrl(input.coverUrl),
    heroUrl: sanitizeUrl(input.heroUrl),
    downloadUrl: sanitizeUrl(input.downloadUrl),
    playUrl: sanitizeUrl(input.playUrl),
    videoUrl: sanitizeUrl(input.videoUrl, 500),
    screenshots: sanitizeScreenshots(input.screenshots),
    releaseHistory: sanitizeHistory(input.releaseHistory),
    changelog: input.changelog.trim().slice(0, 1000),
    featured: Boolean(input.featured),
    buildStatus: input.buildStatus,
    coverTheme: input.coverTheme,
    updatedAt: serverTimestamp(),
  };

  try {
    await updateDoc(doc(db, PROJECTS_COL, projectId), updates);
    return updates;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeProject(projectId: string): Promise<void> {
  const path = `${PROJECTS_COL}/${projectId}`;
  try {
    await deleteDoc(doc(db, PROJECTS_COL, projectId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function toggleProjectStar(
  project: ProjectItem,
  uid: string,
  currentlyStarred: boolean
): Promise<void> {
  const starId = `${project.id}_${uid}`;
  const starRef = doc(db, STARS_COL, starId);
  const projectRef = doc(db, PROJECTS_COL, project.id);

  try {
    const batch = writeBatch(db);
    if (currentlyStarred) {
      batch.delete(starRef);
      batch.update(projectRef, {
        starsCount: Math.max(0, project.starsCount - 1),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(starRef, {
        projectId: project.id,
        userId: uid,
        createdAt: serverTimestamp(),
      });
      batch.update(projectRef, {
        starsCount: project.starsCount + 1,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${STARS_COL}/${starId}`);
  }
}

export async function incrementProjectDownload(
  project: ProjectItem
): Promise<void> {
  const path = `${PROJECTS_COL}/${project.id}`;
  try {
    await updateDoc(doc(db, PROJECTS_COL, project.id), {
      downloads: project.downloads + 1,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveStudioConfig(
  config: Omit<StudioProfile, 'id' | 'ownerId' | 'updatedAt'>,
  ownerUid: string,
  existsInDb: boolean
): Promise<void> {
  const path = `${STUDIO_COL}/main`;
  const cleanSkills = config.skills
    .map((s) => s.trim().slice(0, 30))
    .filter(Boolean)
    .slice(0, 10);

  const payload = {
    id: 'main',
    studioName: config.studioName.trim().slice(0, 60) || 'JHV STUDIO',
    studioTagline: config.studioTagline.trim().slice(0, 80) || 'Indie Games & Apps',
    developerName: config.developerName.trim().slice(0, 60) || 'Jhan Vera · Dev',
    roleLabel: config.roleLabel.trim().slice(0, 40) || 'Desarrollador',
    skills: cleanSkills.length > 0 ? cleanSkills : ['Unity', 'Android', 'HTML5'],
    githubUrl: sanitizeUrl(config.githubUrl, 300),
    twitterUrl: sanitizeUrl(config.twitterUrl, 300),
    portfolioUrl: sanitizeUrl(config.portfolioUrl, 300),
    installBaseUrl: sanitizeUrl(config.installBaseUrl, 300),
    storageLimitGb: Math.max(1, Math.min(1000, Number(config.storageLimitGb) || 50)),
    weeklyDownloads: Math.max(0, Number(config.weeklyDownloads) || 0),
    ownerId: ownerUid,
    updatedAt: serverTimestamp(),
  };

  try {
    if (existsInDb) {
      const { id: _id, ownerId: _ownerId, ...updates } = payload;
      await updateDoc(doc(db, STUDIO_COL, 'main'), updates);
    } else {
      await setDoc(doc(db, STUDIO_COL, 'main'), payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchProjectFeedback(
  projectId: string
): Promise<ProjectFeedback[]> {
  try {
    const q = query(
      collection(db, FEEDBACK_COL),
      where('projectId', '==', projectId),
      limit(30)
    );
    const snap = await getDocs(q);
    const items: ProjectFeedback[] = [];
    snap.forEach((docSnap) => {
      items.push({ id: docSnap.id, ...(docSnap.data() as Omit<ProjectFeedback, 'id'>) });
    });
    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, FEEDBACK_COL);
  }
}

export async function addProjectFeedback(
  projectId: string,
  authorId: string,
  authorName: string,
  rating: number,
  comment: string
): Promise<ProjectFeedback> {
  const payload = {
    projectId,
    authorId,
    authorName: authorName.trim().slice(0, 60) || 'Usuario',
    rating: Math.max(1, Math.min(5, Math.round(rating))),
    comment: comment.trim().slice(0, 500),
    createdAt: serverTimestamp(),
  };
  try {
    const ref = await addDoc(collection(db, FEEDBACK_COL), payload);
    return {
      id: ref.id,
      ...payload,
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, FEEDBACK_COL);
  }
}

export async function deleteProjectFeedback(feedbackId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, FEEDBACK_COL, feedbackId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${FEEDBACK_COL}/${feedbackId}`);
  }
}

// ---------- Bug Reports & Contact ----------
export async function submitBugReport(input: {
  authorId: string;
  authorName: string;
  projectId: string;
  projectTitle: string;
  kind: BugReportKind;
  message: string;
}): Promise<BugReport> {
  const payload = {
    authorId: input.authorId,
    authorName: input.authorName.trim().slice(0, 60) || 'Usuario',
    projectId: input.projectId.trim().slice(0, 128),
    projectTitle: input.projectTitle.trim().slice(0, 80),
    kind: input.kind,
    message: input.message.trim().slice(0, 1000),
    status: 'open' as const,
    createdAt: serverTimestamp(),
  };
  try {
    const ref = await addDoc(collection(db, REPORTS_COL), payload);
    return {
      id: ref.id,
      ...payload,
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, REPORTS_COL);
  }
}

export async function fetchBugReports(isAdmin: boolean, uid: string): Promise<BugReport[]> {
  try {
    const q = isAdmin
      ? query(collection(db, REPORTS_COL), limit(50))
      : query(collection(db, REPORTS_COL), where('authorId', '==', uid), limit(30));
    const snap = await getDocs(q);
    const items: BugReport[] = [];
    snap.forEach((docSnap) => {
      items.push({ id: docSnap.id, ...(docSnap.data() as Omit<BugReport, 'id'>) });
    });
    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, REPORTS_COL);
  }
}

export async function updateBugReportStatus(
  reportId: string,
  status: 'open' | 'resolved'
): Promise<void> {
  try {
    await updateDoc(doc(db, REPORTS_COL, reportId), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${REPORTS_COL}/${reportId}`);
  }
}

export async function deleteBugReport(reportId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, REPORTS_COL, reportId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${REPORTS_COL}/${reportId}`);
  }
}

// ---------- Live Ratings Summary & Admin Reset ----------
export interface RatingSummary {
  average: number;
  count: number;
}

export async function fetchAllFeedbackSummary(): Promise<Record<string, RatingSummary>> {
  try {
    const q = query(collection(db, FEEDBACK_COL), limit(100));
    const snap = await getDocs(q);
    const buckets: Record<string, { sum: number; count: number }> = {};
    snap.forEach((docSnap) => {
      const data = docSnap.data() as { projectId?: string; rating?: number };
      if (!data.projectId || typeof data.rating !== 'number') return;
      if (!buckets[data.projectId]) {
        buckets[data.projectId] = { sum: 0, count: 0 };
      }
      buckets[data.projectId].sum += data.rating;
      buckets[data.projectId].count += 1;
    });
    const result: Record<string, RatingSummary> = {};
    Object.entries(buckets).forEach(([projectId, val]) => {
      result[projectId] = {
        average: Math.round((val.sum / val.count) * 10) / 10,
        count: val.count,
      };
    });
    return result;
  } catch {
    return {};
  }
}

export async function resetAllMetrics(
  projects: ProjectItem[],
  hasConfigInDb: boolean
): Promise<void> {
  try {
    const batch = writeBatch(db);
    projects.forEach((proj) => {
      batch.update(doc(db, PROJECTS_COL, proj.id), {
        downloads: 0,
        starsCount: 0,
        rating: 0,
        updatedAt: serverTimestamp(),
      });
    });
    if (hasConfigInDb) {
      batch.update(doc(db, STUDIO_COL, 'main'), {
        weeklyDownloads: 0,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, PROJECTS_COL);
  }
}
