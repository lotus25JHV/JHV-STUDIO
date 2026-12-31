import { resolveAssetUrl } from '../lib/mediaUtils';

export function DeveloperAvatar({ size = 86 }: { size?: number }) {
  return (
    <div
      style={{ width: size, height: size }}
      className="shrink-0 rounded-full overflow-hidden bg-[#FBD14B] ring-4 ring-white dark:ring-[#24324F] shadow-[0_6px_16px_-6px_rgba(23,33,51,0.28)] flex items-center justify-center p-2.5"
    >
      <img
        src={resolveAssetUrl('/src/assets/images/jhv_programmer_desk.png')}
        alt="Avatar de Jhan Vera · Dev"
        referrerPolicy="no-referrer"
        className="w-full h-full object-contain"
      />
    </div>
  );
}

export function DeskDeveloperIllustration() {
  return (
    <img
      src={resolveAssetUrl('/src/assets/images/jhv_programmer_desk.png')}
      alt=""
      aria-hidden="true"
      referrerPolicy="no-referrer"
      className="hidden sm:block shrink-0 h-[56px] w-auto object-contain select-none -mb-1 drop-shadow-[0_2px_4px_rgba(23,33,51,0.08)]"
    />
  );
}

export function BlueprintFallbackCover({ title }: { title: string }) {
  return (
    <div className="relative w-full h-full bg-[#10213E] flex flex-col justify-between p-4 overflow-hidden">
      <svg
        className="absolute inset-0 w-full h-full opacity-25"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <pattern id="bpGrid" width="22" height="22" patternUnits="userSpaceOnUse">
            <path d="M 22 0 L 0 0 0 22" fill="none" stroke="#60A5FA" strokeWidth="0.6" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#bpGrid)" />
        <circle cx="55%" cy="56%" r="54" fill="none" stroke="#93C5FD" strokeWidth="1.5" strokeDasharray="5 4" />
        <circle cx="55%" cy="56%" r="34" fill="none" stroke="#FBD14B" strokeWidth="1.4" />
        <circle cx="55%" cy="56%" r="12" fill="none" stroke="#93C5FD" strokeWidth="1.2" />
        <line x1="15%" y1="56%" x2="95%" y2="56%" stroke="#60A5FA" strokeWidth="0.8" />
        <line x1="55%" y1="22%" x2="55%" y2="88%" stroke="#60A5FA" strokeWidth="0.8" />
      </svg>
      <div className="relative z-10 mt-10">
        <p className="font-display text-lg font-extrabold leading-tight text-white tracking-tight drop-shadow">
          {title}
        </p>
      </div>
      <div className="relative z-10 flex items-center justify-end">
        <span className="text-[11px] font-mono text-[#93C5FD]/90">3D CAD / SIM</span>
      </div>
    </div>
  );
}
