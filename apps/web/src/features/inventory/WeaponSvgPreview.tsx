import { memo } from 'react';
import { WEAPON_CATALOG, WEAPON_RARITY_META, type WeaponCategory, type WeaponId } from '@neon-veil/shared';

interface WeaponSvgPreviewProps {
  weaponId: WeaponId;
  locked?: boolean;
  compact?: boolean;
}

function getSilhouettePath(category: WeaponCategory): {
  body: string;
  barrel: string;
  accent: string;
} {
  switch (category) {
    case 'pistol':
      return {
        body: 'M62 72 L152 72 L162 88 L128 88 L122 104 L98 104 L104 128 L76 128 L70 92 L56 88 Z',
        barrel: 'M152 75 L196 75 L196 84 L158 84 Z',
        accent: 'M72 78 L142 78 L146 82 L72 82 Z',
      };
    case 'smg':
      return {
        body: 'M46 74 L164 74 L170 92 L134 92 L126 124 L106 124 L112 92 L82 92 L72 118 L54 118 L60 90 L42 86 Z',
        barrel: 'M164 78 L216 78 L216 86 L168 86 Z',
        accent: 'M58 80 L152 80 L156 85 L58 85 Z',
      };
    case 'shotgun':
      return {
        body: 'M32 76 L154 76 L162 94 L118 94 L94 114 L64 122 L30 112 L48 94 Z',
        barrel: 'M154 74 L232 74 L232 82 L158 82 Z M158 85 L220 85 L220 91 L160 91 Z',
        accent: 'M72 81 L148 81 L152 86 L72 86 Z',
      };
    case 'assault_rifle':
      return {
        body: 'M34 74 L166 74 L172 92 L138 92 L144 122 L122 124 L116 94 L84 94 L72 118 L46 116 L54 90 L32 88 Z',
        barrel: 'M166 78 L228 78 L228 84 L170 84 Z',
        accent: 'M66 79 L158 79 L160 84 L66 84 Z',
      };
    case 'sniper_rifle':
      return {
        body: 'M24 76 L158 76 L162 92 L124 92 L116 112 L94 112 L98 94 L66 94 L52 118 L22 112 L34 90 Z',
        barrel: 'M158 78 L256 78 L256 83 L160 83 Z M84 62 L146 62 L150 70 L84 70 Z',
        accent: 'M76 80 L152 80 L156 84 L76 84 Z',
      };
    case 'special':
      return {
        body: 'M36 70 L164 68 L178 86 L166 100 L122 100 L110 122 L84 122 L88 98 L48 98 L34 86 Z',
        barrel: 'M170 72 L238 72 L246 80 L238 88 L172 88 Z',
        accent: 'M62 77 L218 77 L224 83 L62 83 Z',
      };
  }
}

/**
 * Original procedural cyberpunk schematic SVG preview tinted by weapon rarity and emitter hue.
 */
export const WeaponSvgPreview = memo(function WeaponSvgPreview({
  weaponId,
  locked = false,
  compact = false,
}: WeaponSvgPreviewProps) {
  const weapon = WEAPON_CATALOG[weaponId];
  const rarity = WEAPON_RARITY_META[weapon.rarity];
  const paths = getSilhouettePath(weapon.category);
  const strokeColor = locked ? '#475569' : weapon.colorHex;
  const glowColor = locked ? '#334155' : rarity.accentHex;

  return (
    <div
      className={`relative overflow-hidden rounded border bg-[#060913]/90 ${
        compact ? 'h-20' : 'h-40'
      }`}
      style={{ borderColor: `${glowColor}55` }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(34,211,238,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(34,211,238,0.08) 1px, transparent 1px)',
          backgroundSize: '18px 18px',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(circle at 50% 50%, ${glowColor}24, transparent 70%)`,
        }}
      />

      <svg
        viewBox="0 0 280 160"
        role="img"
        aria-label={`${weapon.name} schematic preview`}
        className={`relative z-10 h-full w-full transition-transform duration-300 ${
          locked ? 'opacity-45 grayscale' : 'drop-shadow-[0_0_12px_rgba(34,211,238,0.35)]'
        }`}
      >
        <circle
          cx="140"
          cy="82"
          r="54"
          fill="none"
          stroke={glowColor}
          strokeOpacity="0.22"
          strokeDasharray="4 6"
          strokeWidth="1"
        />
        <line x1="20" y1="82" x2="260" y2="82" stroke={glowColor} strokeOpacity="0.16" />
        <path
          d={paths.body}
          fill="#0f172a"
          stroke={strokeColor}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d={paths.barrel}
          fill="#1e293b"
          stroke={strokeColor}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path d={paths.accent} fill={glowColor} fillOpacity="0.85" />
      </svg>

      {locked ? (
        <span className="absolute right-2 top-2 z-20 rounded border border-rose-400/50 bg-rose-950/85 px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-rose-200">
          Classified // Locked
        </span>
      ) : (
        <span
          className={`absolute right-2 top-2 z-20 rounded border px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider ${rarity.badgeBorderClass} ${rarity.badgeBgClass} ${rarity.badgeTextClass}`}
        >
          {rarity.label}
        </span>
      )}
    </div>
  );
});
