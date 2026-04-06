import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['var(--font-display)'],
        mono:    ['var(--font-mono)'],
      },
      colors: {
        ink:   '#080A0F',
        panel: '#0F1218',
        card:  '#161B25',
        rim:   '#1E2533',
        muted: '#2C3548',
        ghost: '#4A5568',
        dim:   '#718096',
        blood: '#C0392B',
        flare: '#E74C3C',
        pulse: '#FF6B6B',
        safe:  '#27AE60',
        lime:  '#2ECC71',
        amber: '#F39C12',
        gold:  '#F1C40F',
        ice:   '#74B9FF',
      },
      keyframes: {
        'ring-pulse': {
          '0%,100%': { transform: 'scale(1)', opacity: '0.6' },
          '50%': { transform: 'scale(1.18)', opacity: '0' },
        },
        'sos-beat': {
          '0%,100%': { transform: 'scale(1)', boxShadow: '0 0 0 0 rgba(231,76,60,0.7)' },
          '50%': { transform: 'scale(1.04)', boxShadow: '0 0 0 24px rgba(231,76,60,0)' },
        },
        'slide-in': {
          from: { opacity: '0', transform: 'translateY(12px)' },
          to:   { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          from: { opacity: '0' },
          to:   { opacity: '1' },
        },
        'scan': {
          '0%':   { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100%)' },
        },
        'blink': {
          '0%,100%': { opacity: '1' },
          '50%':     { opacity: '0.2' },
        },
        'shake': {
          '0%,100%': { transform: 'translateX(0)' },
          '20%':     { transform: 'translateX(-6px)' },
          '40%':     { transform: 'translateX(6px)' },
          '60%':     { transform: 'translateX(-4px)' },
          '80%':     { transform: 'translateX(4px)' },
        },
        'spin-slow': {
          from: { transform: 'rotate(0deg)' },
          to:   { transform: 'rotate(360deg)' },
        },
      },
      animation: {
        'ring-pulse': 'ring-pulse 2s ease-out infinite',
        'sos-beat':   'sos-beat 1.4s ease-in-out infinite',
        'slide-in':   'slide-in 0.35s ease-out forwards',
        'fade-in':    'fade-in 0.4s ease-out forwards',
        'scan':       'scan 2.5s linear infinite',
        'blink':      'blink 1.1s ease-in-out infinite',
        'shake':      'shake 0.5s ease-in-out',
        'spin-slow':  'spin-slow 8s linear infinite',
      },
    },
  },
  plugins: [],
}
export default config
