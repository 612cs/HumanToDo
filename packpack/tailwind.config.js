/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // 主色调 - 多巴胺高饱和度色彩
        'dopamine': {
          green: '#4ADE80',    // 舒适区 - 薄荷绿
          yellow: '#FACC15',   // 警戒区 - 柠檬黄
          red: '#EF4444',      // 危险区 - 糖果红
          purple: '#8B5CF6',   // 强调色 - 电光紫
          blue: '#3B82F6',     // 辅助色 - 天空蓝
          pink: '#EC4899',     // 点缀色 - 樱花粉
        },
        // 中性色
        'neutral': {
          50: '#FAFAFA',
          100: '#F5F5F5',
          200: '#E5E5E5',
          600: '#525252',
          800: '#262626',
          900: '#171717',
        }
      },
      borderRadius: {
        'xl': '1rem',
        '2xl': '1.5rem',
        '3xl': '2rem',
      },
      boxShadow: {
        'dopamine': '0 4px 20px rgba(139, 92, 246, 0.15)',
        'dopamine-lg': '0 8px 30px rgba(139, 92, 246, 0.25)',
      },
      animation: {
        'shimmer': 'shimmer 2s infinite',
      },
      keyframes: {
        shimmer: {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(100%)' },
        }
      }
    }
  },
}
