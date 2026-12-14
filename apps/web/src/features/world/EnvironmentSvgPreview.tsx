import { memo } from 'react';
import { ENVIRONMENT_CATALOG, type EnvironmentId } from '@neon-veil/shared';

interface EnvironmentSvgPreviewProps {
  environmentId: EnvironmentId;
  locked?: boolean;
  compact?: boolean;
}

/**
 * Procedural cyberpunk vector schematic preview representing each of the
 * 5 game environments without relying on external URLs.
 */
export const EnvironmentSvgPreview = memo(function EnvironmentSvgPreview({
  environmentId,
  locked = false,
  compact = false,
}: EnvironmentSvgPreviewProps) {
  const env = ENVIRONMENT_CATALOG[environmentId];
  const accent = locked ? '#475569' : env.accentHex;
  const secondary = locked ? '#334155' : env.secondaryHex;

  return (
    <div
      className={`relative overflow-hidden rounded border bg-[#050812]/95 ${
        compact ? 'h-24' : 'h-44'
      }`}
      style={{ borderColor: `${accent}55` }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          backgroundImage: `linear-gradient(to right, ${accent}22 1px, transparent 1px), linear-gradient(to bottom, ${accent}22 1px, transparent 1px)`,
          backgroundSize: '20px 20px',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(circle at 50% 45%, ${accent}28, transparent 72%)`,
        }}
      />

      <svg
        viewBox="0 0 320 150"
        role="img"
        aria-label={`${env.name} environment preview`}
        className={`relative z-10 h-full w-full ${locked ? 'opacity-45 grayscale' : ''}`}
      >
        {environmentId === 'neon_city' ? (
          <g>
            <path d="M0 140 V78 H34 V46 H68 V88 H96 V34 H134 V95 H172 V24 H212 V88 H250 V52 H288 V92 H320 V140 Z" fill="#0f172a" stroke={accent} strokeWidth="1.6" />
            <line x1="0" y1="118" x2="320" y2="118" stroke={secondary} strokeWidth="2" strokeDasharray="10 8" />
          </g>
        ) : null}

        {environmentId === 'underground_sector' ? (
          <g>
            <path d="M18 140 V44 L54 24 H266 L302 44 V140 Z" fill="#081519" stroke={accent} strokeWidth="1.8" />
            <rect x="64" y="48" width="46" height="72" fill="#0f252c" stroke={secondary} strokeWidth="1.4" />
            <rect x="210" y="48" width="46" height="72" fill="#0f252c" stroke={secondary} strokeWidth="1.4" />
            <circle cx="160" cy="84" r="24" fill="none" stroke={accent} strokeWidth="2" />
          </g>
        ) : null}

        {environmentId === 'industrial_zone' ? (
          <g>
            <rect x="26" y="46" width="64" height="84" fill="#1c1410" stroke={accent} strokeWidth="1.6" />
            <rect x="38" y="22" width="16" height="24" fill="#292524" stroke={secondary} strokeWidth="1.2" />
            <path d="M110 130 L132 54 H218 L244 130 Z" fill="#17110d" stroke={accent} strokeWidth="1.6" />
            <rect x="148" y="92" width="54" height="22" fill={secondary} fillOpacity="0.35" stroke={secondary} strokeWidth="1.4" />
            <line x1="230" y1="30" x2="296" y2="56" stroke={accent} strokeWidth="2" />
          </g>
        ) : null}

        {environmentId === 'cyber_research' ? (
          <g>
            <rect x="30" y="28" width="260" height="104" rx="6" fill="#100d24" stroke={accent} strokeWidth="1.6" />
            <circle cx="92" cy="80" r="22" fill="#1e1b4b" stroke={secondary} strokeWidth="1.6" />
            <circle cx="160" cy="80" r="28" fill="#1e1b4b" stroke={accent} strokeWidth="2" />
            <circle cx="228" cy="80" r="22" fill="#1e1b4b" stroke={secondary} strokeWidth="1.6" />
          </g>
        ) : null}

        {environmentId === 'rooftop_district' ? (
          <g>
            <path d="M24 128 L66 84 H254 L296 128 Z" fill="#0c1526" stroke={accent} strokeWidth="1.8" />
            <rect x="146" y="18" width="28" height="66" fill="#162138" stroke={secondary} strokeWidth="1.6" />
            <line x1="160" y1="6" x2="160" y2="18" stroke={accent} strokeWidth="2.5" />
            <circle cx="160" cy="105" r="18" fill="none" stroke={accent} strokeDasharray="4 4" strokeWidth="1.4" />
          </g>
        ) : null}
      </svg>

      <span
        className="absolute right-2 top-2 z-20 rounded border px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider"
        style={{
          borderColor: `${accent}88`,
          backgroundColor: 'rgba(5, 8, 18, 0.85)',
          color: locked ? '#94a3b8' : accent,
        }}
      >
        {locked ? 'Sector Locked' : `Diff ${env.difficultyRating}/5 // ${env.difficultyLabel}`}
      </span>
    </div>
  );
});
