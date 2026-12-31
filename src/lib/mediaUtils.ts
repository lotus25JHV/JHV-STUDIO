export function toYoutubeEmbedUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'youtu.be') {
      const id = parsed.pathname.slice(1).split('/')[0];
      return /^[a-zA-Z0-9_-]{6,15}$/.test(id)
        ? `https://www.youtube-nocookie.com/embed/${id}`
        : null;
    }
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const v = parsed.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{6,15}$/.test(v)) {
        return `https://www.youtube-nocookie.com/embed/${v}`;
      }
      const embedMatch = parsed.pathname.match(/\/embed\/([a-zA-Z0-9_-]{6,15})/);
      if (embedMatch) {
        return `https://www.youtube-nocookie.com/embed/${embedMatch[1]}`;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export async function resizeImageToDataUrl(
  file: File,
  maxWidth = 540,
  maxHeight = 720,
  quality = 0.78
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Formato de imagen no válido.'));
      img.onload = () => {
        let { width, height } = img;
        const ratio = Math.min(maxWidth / width, maxHeight / height, 1);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('No se pudo procesar la imagen.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

const LOCAL_COVER_PREFIX = 'jhv_local_cover_';

export function saveLocalCover(projectId: string, dataUrl: string): void {
  try {
    localStorage.setItem(`${LOCAL_COVER_PREFIX}${projectId}`, dataUrl);
  } catch {
    // ignore quota errors gracefully
  }
}

export function getLocalCover(projectId: string): string | null {
  try {
    return localStorage.getItem(`${LOCAL_COVER_PREFIX}${projectId}`);
  } catch {
    return null;
  }
}

export function removeLocalCover(projectId: string): void {
  try {
    localStorage.removeItem(`${LOCAL_COVER_PREFIX}${projectId}`);
  } catch {
    // ignore storage errors
  }
}

export function formatBytesToMb(bytes: number): number {
  return Math.round((bytes / (1024 * 1024)) * 10) / 10;
}

export function resolveAssetUrl(url: string): string {
  if (!url) return '';
  if (url.startsWith('/src/assets/')) {
    const base = import.meta.env.BASE_URL || '/';
    return `${base.endsWith('/') ? base : `${base}/`}${url.slice(1)}`;
  }
  return url;
}
