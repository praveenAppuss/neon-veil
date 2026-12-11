import { memo } from 'react';

interface RainStreakSpec {
  id: number;
  left: string;
  height: string;
  duration: string;
  delay: string;
  opacity: string;
}

const RAIN_STREAKS: RainStreakSpec[] = [
  { id: 1, left: '6%', height: '84px', duration: '1.9s', delay: '-0.4s', opacity: 'opacity-25' },
  { id: 2, left: '13%', height: '110px', duration: '2.3s', delay: '-1.2s', opacity: 'opacity-30' },
  { id: 3, left: '21%', height: '72px', duration: '1.7s', delay: '-0.8s', opacity: 'opacity-20' },
  { id: 4, left: '29%', height: '124px', duration: '2.5s', delay: '-1.9s', opacity: 'opacity-30' },
  { id: 5, left: '38%', height: '90px', duration: '2.0s', delay: '-0.2s', opacity: 'opacity-20' },
  { id: 6, left: '47%', height: '116px', duration: '2.2s', delay: '-1.5s', opacity: 'opacity-25' },
  { id: 7, left: '56%', height: '76px', duration: '1.8s', delay: '-0.9s', opacity: 'opacity-20' },
  { id: 8, left: '64%', height: '128px', duration: '2.6s', delay: '-2.1s', opacity: 'opacity-35' },
  { id: 9, left: '73%', height: '92px', duration: '2.1s', delay: '-0.6s', opacity: 'opacity-25' },
  { id: 10, left: '82%', height: '108px', duration: '2.4s', delay: '-1.7s', opacity: 'opacity-30' },
  { id: 11, left: '90%', height: '80px', duration: '1.85s', delay: '-1.1s', opacity: 'opacity-20' },
  { id: 12, left: '95%', height: '112px', duration: '2.35s', delay: '-0.3s', opacity: 'opacity-25' },
];

/**
 * Original CSS + SVG dystopian city skyline, atmospheric neon fog,
 * subtle warning beacons, and reduced-motion-safe cyberpunk rain.
 */
export const CyberpunkBackdrop = memo(function CyberpunkBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden bg-[#04060B]"
    >
      {/* Sky gradient */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 50% 12%, rgba(168, 85, 247, 0.16), transparent 55%), radial-gradient(ellipse at 20% 55%, rgba(34, 211, 238, 0.12), transparent 48%), linear-gradient(180deg, #03050a 0%, #070b14 52%, #0d091c 100%)',
        }}
      />

      {/* Drifting neon haze */}
      <div className="nv-fog-drift absolute -left-24 top-1/4 h-96 w-96 rounded-full bg-cyan-500/10 blur-[120px]" />
      <div className="nv-fog-drift absolute -right-24 top-1/3 h-[28rem] w-[28rem] rounded-full bg-purple-600/15 blur-[140px]" />

      {/* Distant cybernetic megastructures SVG */}
      <svg
        className="absolute bottom-0 left-0 h-[62vh] w-full object-cover opacity-80"
        viewBox="0 0 1440 520"
        preserveAspectRatio="xMidYMax slice"
      >
        <defs>
          <linearGradient id="nvTowerBack" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#12182b" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#05070c" stopOpacity="1" />
          </linearGradient>
          <linearGradient id="nvTowerMid" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0d1323" stopOpacity="0.98" />
            <stop offset="100%" stopColor="#04060b" stopOpacity="1" />
          </linearGradient>
          <linearGradient id="nvHorizonGlow" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.1" />
            <stop offset="50%" stopColor="#a855f7" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.1" />
          </linearGradient>
        </defs>

        {/* Distant spires */}
        <path
          d="M0 520 V260 H70 V190 H130 V290 H210 V140 H285 V250 H360 V110 H430 V270 H520 V175 H590 V310 H680 V75 H760 V265 H850 V155 H935 V285 H1030 V95 H1110 V240 H1210 V180 H1300 V290 H1375 V205 H1440 V520 Z"
          fill="url(#nvTowerBack)"
        />

        {/* Spire antenna & central Veil citadel silhouette */}
        <rect x="716" y="24" width="3" height="52" fill="#334155" />
        <rect x="1066" y="42" width="3" height="54" fill="#334155" />
        <rect x="392" y="54" width="3" height="56" fill="#334155" />

        {/* Foreground stepped blocks */}
        <path
          d="M0 520 V350 H95 V295 H175 V380 H265 V270 H345 V395 H465 V315 H555 V415 H645 V255 H795 V410 H890 V310 H980 V385 H1085 V245 H1175 V375 H1275 V300 H1365 V395 H1440 V520 Z"
          fill="url(#nvTowerMid)"
        />

        {/* Neon window accents */}
        <g fill="#22d3ee" fillOpacity="0.42">
          <rect x="230" y="165" width="34" height="3" />
          <rect x="230" y="175" width="22" height="2" />
          <rect x="698" y="102" width="44" height="3" />
          <rect x="698" y="114" width="28" height="2" />
          <rect x="1048" y="122" width="42" height="3" />
          <rect x="378" y="138" width="36" height="3" />
          <rect x="1104" y="274" width="52" height="3" />
          <rect x="666" y="286" width="108" height="3" />
        </g>

        <g fill="#a855f7" fillOpacity="0.48">
          <rect x="536" y="196" width="32" height="3" />
          <rect x="868" y="182" width="44" height="3" />
          <rect x="1228" y="204" width="46" height="3" />
          <rect x="284" y="302" width="40" height="3" />
          <rect x="910" y="334" width="48" height="3" />
        </g>

        {/* Subtle red warning beacons */}
        <circle cx="717.5" cy="22" r="3" fill="#f43f5e" className="nv-beacon-pulse" />
        <circle cx="1067.5" cy="40" r="3" fill="#f43f5e" className="nv-beacon-pulse" />
        <circle cx="393.5" cy="52" r="2.5" fill="#f43f5e" className="nv-beacon-pulse" />

        {/* Horizon neon seam */}
        <rect x="0" y="424" width="1440" height="2" fill="url(#nvHorizonGlow)" />
      </svg>

      {/* Atmospheric rain layer */}
      <div className="absolute inset-0 overflow-hidden">
        {RAIN_STREAKS.map((drop) => (
          <span
            key={drop.id}
            className={`nv-rain-streak absolute top-0 w-px bg-gradient-to-b from-transparent via-cyan-300/70 to-transparent ${drop.opacity}`}
            style={{
              left: drop.left,
              height: drop.height,
              animationDuration: drop.duration,
              animationDelay: drop.delay,
            }}
          />
        ))}
      </div>

      {/* Subtle perspective grid floor + vignette + scanlines */}
      <div className="nv-grid-backdrop absolute inset-0 opacity-45" />
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, transparent 38%, rgba(3, 5, 10, 0.78) 100%)',
        }}
      />
      <div className="nv-scanline-overlay absolute inset-0 opacity-25" />
    </div>
  );
});
