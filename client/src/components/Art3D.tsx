import React from 'react';

export type VisualKind = 'practice' | 'interview' | 'evolution' | 'document';

const ASSET_MAP: Record<VisualKind, string> = {
  practice: '/assets/3d-practice.jpg',
  interview: '/assets/3d-interview.jpg',
  evolution: '/assets/3d-evolution.jpg',
  document: '/assets/3d-document.jpg',
};

/**
 * Рендерит студийную 3D-иллюстрацию из /public/assets с режимом смешивания multiply,
 * чтобы мягкий светлый фон органично растворялся в карточках Сбера (#EFF8F5 / #FFFFFF).
 * Если конкретный файл не загрузился (например, документ), плавно рисует чистую акриловую 3D-сцену.
 */
export const SberVisual: React.FC<{
  kind: VisualKind;
  alt?: string;
  className?: string;
}> = ({ kind, alt = '', className = 'w-full h-full object-contain' }) => {
  const [fallback, setFallback] = React.useState(false);

  if (fallback) {
    return (
      <svg
        viewBox="0 0 160 160"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="docGlass" x1="34" y1="24" x2="120" y2="136" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#E6F4F9" />
            <stop offset="55%" stopColor="#CBE8F4" />
            <stop offset="100%" stopColor="#A9DAEC" />
          </linearGradient>
          <radialGradient id="docBadge" cx="0.35" cy="0.3" r="0.7">
            <stop offset="0%" stopColor="#77EC7E" />
            <stop offset="60%" stopColor="#21A038" />
            <stop offset="100%" stopColor="#147D2D" />
          </radialGradient>
        </defs>
        <ellipse cx="80" cy="142" rx="44" ry="8" fill="#14171A" fillOpacity="0.08" />
        <rect
          x="38"
          y="22"
          width="76"
          height="104"
          rx="14"
          fill="url(#docGlass)"
          stroke="#FFFFFF"
          strokeWidth="2"
        />
        <rect x="52" y="42" width="44" height="5" rx="2.5" fill="#7CA8BE" fillOpacity="0.55" />
        <rect x="52" y="56" width="48" height="4" rx="2" fill="#7CA8BE" fillOpacity="0.4" />
        <rect x="52" y="68" width="36" height="4" rx="2" fill="#7CA8BE" fillOpacity="0.4" />
        <rect x="52" y="80" width="42" height="4" rx="2" fill="#7CA8BE" fillOpacity="0.4" />
        <circle cx="110" cy="112" r="22" fill="url(#docBadge)" stroke="#FFFFFF" strokeWidth="2.5" />
        <path
          d="M101 112.5L107.2 118.5L119.5 105.5"
          stroke="#FFFFFF"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <img
      src={ASSET_MAP[kind]}
      alt={alt}
      loading="lazy"
      onError={() => setFallback(true)}
      className={`${className} mix-blend-multiply select-none`}
    />
  );
};
