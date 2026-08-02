/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // 暗黑科幻系统流配色（与方案 6.2 一致）
        base: '#0a0a0f',          // 深黑底
        panel: 'rgba(20,20,35,0.6)', // 玻璃面板
        'panel-solid': '#14142a',  // 不透明面板备份
        'accent-purple': '#a855f7', // 暗紫辉光
        'accent-gold': '#fbbf24',   // 青金点缀
        'accent-cyan': '#7df9ff',   // 青光点缀
        'text-main': '#e2e8f0',
        'text-dim': '#94a3b8',
        'border-glow': 'rgba(168,85,247,0.4)',
        'danger': '#ef4444',
        'success': '#22c55e',
      },
      fontFamily: {
        mono: ['JetBrains Mono', 'Consolas', 'Monaco', 'monospace'],
        zh: ['"Source Han Serif SC"', '"Noto Serif SC"', 'serif'],
      },
      boxShadow: {
        'glow-purple': '0 0 20px rgba(168,85,247,0.5), inset 0 0 10px rgba(168,85,247,0.2)',
        'glow-gold': '0 0 15px rgba(251,191,36,0.5)',
        'glow-cyan': '0 0 15px rgba(125,249,255,0.5)',
      },
      keyframes: {
        scan: {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100%)' },
        },
        'pulse-glow': {
          '0%, 100%': { opacity: '0.6' },
          '50%': { opacity: '1' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% center' },
          '100%': { backgroundPosition: '200% center' },
        },
      },
      animation: {
        scan: 'scan 4s linear infinite',
        'pulse-glow': 'pulse-glow 2s ease-in-out infinite',
        shimmer: 'shimmer 3s linear infinite',
      },
    },
  },
  plugins: [],
};
