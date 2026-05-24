/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Light mode — Thème Épuré Comptable
        'bg-main':  '#F8FAFC',
        'bg-card':  '#FFFFFF',
        'txt-main': '#1E3A8A',
        'txt-body': '#191c1e',
        'txt-muted':'#64748b',
        'act':      '#2563EB',
        'brd':      '#E2E8F0',
        // Dark mode — Ardoise Profond
        'dk-bg':    '#0F172A',
        'dk-card':  '#1E293B',
        'dk-txt':   '#F8FAFC',
        'dk-muted': '#94a3b8',
        'dk-act':   '#3B82F6',
        'dk-brd':   '#334155',
      },
      fontFamily: { sans: ['Inter', 'sans-serif'] },
      borderRadius: { DEFAULT: '0.25rem' },
    },
  },
  plugins: [],
}
