/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'accessibility': {
          'focus': '#2563eb',
          'success': '#16a34a',
          'warning': '#ea580c',
          'error': '#dc2626',
          'listening': '#eab308',
          'calm': '#64748b'
        }
      },
      animation: {
        'pulse-glow': 'pulse-glow 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'edge-glow': 'edge-glow 3s ease-in-out infinite',
      },
      keyframes: {
        'pulse-glow': {
          '0%, 100%': { boxShadow: '0 0 20px rgba(37, 99, 235, 0.5)' },
          '50%': { boxShadow: '0 0 40px rgba(37, 99, 235, 0.8)' }
        },
        'edge-glow': {
          '0%, 100%': { boxShadow: 'inset 0 0 20px rgba(234, 179, 8, 0.5)' },
          '50%': { boxShadow: 'inset 0 0 40px rgba(234, 179, 8, 0.8)' }
        }
      }
    },
  },
  plugins: [],
}
