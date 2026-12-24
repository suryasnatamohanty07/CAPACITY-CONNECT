import React from 'react';

/* Sleek geometric brand mark echoing the reference logo style */
export function BrandLogo({ light = true, compact = false }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#3aa17e]/20 ring-1 ring-[#3aa17e]/50">
        <svg viewBox="0 0 36 36" className="h-6 w-6" fill="none" aria-hidden="true">
          <path
            d="M7 13C7 10.79 8.79 9 11 9H22L28 15L22 21H14"
            stroke="#5ee3b4"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M29 23C29 25.21 27.21 27 25 27H14L8 21L14 15H22"
            stroke="#3aa17e"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      {!compact && (
        <div className="leading-tight">
          <span
            className={`font-display-bold text-base tracking-tight ${
              light ? 'text-white' : 'text-[#1d1e1b]'
            }`}
          >
            CAPACITY
          </span>
          <span className="font-display-bold ml-1 text-base tracking-tight text-[#3aa17e]">
            CONNECT
          </span>
        </div>
      )}
    </div>
  );
}

/* Organic smooth wave divider connecting dark-grid and warm-cream sections */
export function WaveDivider({ topColor = '#1d1e1b', bottomColor = '#fff1ce', flip = false }) {
  return (
    <div
      className="relative -my-px w-full overflow-hidden leading-none"
      style={{ backgroundColor: topColor }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 1440 90"
        preserveAspectRatio="none"
        className={`block h-10 w-full sm:h-14 md:h-16 ${flip ? 'scale-x-[-1]' : ''}`}
      >
        <path
          d="M0,46 C180,96 360,-4 540,44 C720,92 920,8 1120,48 C1260,76 1370,56 1440,34 L1440,92 L0,92 Z"
          fill={bottomColor}
        />
      </svg>
    </div>
  );
}

/* Decorative 3D-inspired educational motifs inspired by the reference visual */
export function PencilMotif({ className = '' }) {
  return (
    <svg viewBox="0 0 120 44" className={className} fill="none" aria-hidden="true">
      <rect x="28" y="8" width="76" height="28" rx="6" fill="#2f9e73" />
      <rect x="28" y="16" width="76" height="10" fill="#46bd90" />
      <polygon points="28,8 4,22 28,36" fill="#f7d7a8" />
      <polygon points="12,17.5 4,22 12,26.5" fill="#1d1e1b" />
      <rect x="96" y="8" width="12" height="28" rx="2" fill="#e5ebe8" />
      <rect x="106" y="8" width="10" height="28" rx="4" fill="#f58a1f" />
    </svg>
  );
}

export function BookMotif({ className = '' }) {
  return (
    <svg viewBox="0 0 80 88" className={className} fill="none" aria-hidden="true">
      <rect x="12" y="12" width="56" height="68" rx="10" fill="#287c5d" />
      <rect x="8" y="8" width="56" height="68" rx="10" fill="#42b88c" stroke="#1d1e1b" strokeWidth="2.5" />
      <rect x="16" y="18" width="38" height="20" rx="5" fill="#d9f5e8" />
      <rect x="16" y="46" width="38" height="6" rx="3" fill="#287c5d" />
      <rect x="16" y="56" width="24" height="6" rx="3" fill="#287c5d" />
      <path d="M56 76H18C13 76 11 73 11 69C11 65 14 63 18 63H64" stroke="#fff8e7" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

export function BulbMotif({ className = '' }) {
  return (
    <svg viewBox="0 0 84 96" className={className} fill="none" aria-hidden="true">
      <circle cx="42" cy="36" r="28" fill="#f9b932" />
      <circle cx="42" cy="36" r="21" fill="#ffd25a" opacity="0.65" />
      <path d="M31 58C31 63 35 66 42 66C49 66 53 63 53 58L55 48H29L31 58Z" fill="#f58a1f" />
      <path d="M35 44C35 38 39 36 42 30C45 36 49 38 49 44" stroke="#fff8e7" strokeWidth="3.2" strokeLinecap="round" />
      <rect x="31" y="65" width="22" height="6" rx="3" fill="#94a3b8" />
      <rect x="33" y="73" width="18" height="6" rx="3" fill="#64748b" />
      <path d="M36 81H48C48 84.5 45.3 87 42 87C38.7 87 36 84.5 36 81Z" fill="#475569" />
    </svg>
  );
}

export function FeatureIllustration({ kind }) {
  if (kind === 'virtual') {
    return (
      <svg viewBox="0 0 160 120" className="h-28 w-36 drop-shadow-xl" fill="none">
        <ellipse cx="80" cy="108" rx="48" ry="8" fill="#000" opacity="0.35" />
        {/* Blue bottom book */}
        <rect x="28" y="74" width="104" height="24" rx="7" fill="#3b82f6" />
        <rect x="34" y="80" width="90" height="12" rx="4" fill="#fff8e7" />
        <rect x="26" y="74" width="16" height="24" rx="6" fill="#2563eb" />
        {/* Orange top book */}
        <rect x="36" y="50" width="90" height="24" rx="7" fill="#f58a1f" />
        <rect x="44" y="56" width="74" height="12" rx="4" fill="#fff8e7" />
        <rect x="34" y="50" width="16" height="24" rx="6" fill="#d96b0b" />
        {/* Graduation cap */}
        <polygon points="80,14 128,32 80,50 32,32" fill="#374151" />
        <polygon points="80,14 128,32 80,44 32,32" fill="#4b5563" />
        <rect x="58" y="39" width="44" height="12" rx="5" fill="#1f2937" />
        <path d="M116 36V56" stroke="#f9b932" strokeWidth="4" strokeLinecap="round" />
        <circle cx="116" cy="59" r="5" fill="#f9b932" />
      </svg>
    );
  }
  if (kind === 'goal') {
    return (
      <svg viewBox="0 0 160 120" className="h-28 w-36 drop-shadow-xl" fill="none">
        <ellipse cx="80" cy="104" rx="42" ry="8" fill="#000" opacity="0.35" />
        <path d="M48 56V82C48 92 112 92 112 82V56" fill="#334155" />
        <polygon points="80,18 136,42 80,66 24,42" fill="#475569" />
        <polygon points="80,22 126,42 80,60 34,42" fill="#64748b" />
        <circle cx="80" cy="42" r="5" fill="#f9b932" />
        <path d="M84 42L120 56V82" stroke="#f9b932" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M115 82H125L127 94H113L115 82Z" fill="#f58a1f" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 160 120" className="h-28 w-36 drop-shadow-xl" fill="none">
      <ellipse cx="80" cy="106" rx="40" ry="8" fill="#000" opacity="0.35" />
      <circle cx="78" cy="58" r="38" fill="#3b82f6" />
      <path d="M78 58 L78 20 A38 38 0 0 1 114 48 Z" fill="#facc15" />
      <path d="M78 58 L114 48 A38 38 0 0 1 92 94 Z" fill="#e85a4f" />
      <path d="M78 58 L78 20 A38 38 0 0 0 42 70 Z" fill="#4f8fc9" />
      <path d="M78 58 L78 58" stroke="#fff" strokeWidth="2" />
      <circle cx="78" cy="58" r="10" fill="#1d1e1b" opacity="0.12" />
    </svg>
  );
}
