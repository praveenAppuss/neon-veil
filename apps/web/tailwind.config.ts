import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        veil: {
          obsidian: 'var(--nv-bg-obsidian)',
          charcoal: 'var(--nv-bg-charcoal)',
          surface: 'var(--nv-bg-surface)',
          elevated: 'var(--nv-bg-elevated)',
          border: 'var(--nv-border-subtle)',
          cyan: 'var(--nv-accent-cyan)',
          violet: 'var(--nv-accent-violet)',
          crimson: 'var(--nv-accent-warning)',
          emerald: 'var(--nv-accent-ok)',
          text: 'var(--nv-text-primary)',
          muted: 'var(--nv-text-muted)',
        },
      },
      fontFamily: {
        display: ['var(--nv-font-display)'],
        sans: ['var(--nv-font-sans)'],
        mono: ['var(--nv-font-mono)'],
      },
      boxShadow: {
        'neon-cyan': '0 0 24px rgba(34, 211, 238, 0.22)',
        'neon-violet': '0 0 28px rgba(168, 85, 247, 0.24)',
        'neon-crimson': '0 0 20px rgba(244, 63, 94, 0.22)',
      },
      spacing: {
        'shell-header': '3.75rem',
        'shell-footer': '2.5rem',
      },
    },
  },
  plugins: [],
};

export default config;
