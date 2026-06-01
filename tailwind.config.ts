import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        orbit: {
          50:  '#EDF3FA',
          100: '#D5E4F5',
          200: '#AECAEB',
          300: '#7DAEDE',
          400: '#4D92D1',
          500: '#2C5F8A',
          600: '#1A3A5C',
          700: '#132B44',
          800: '#0C1D2D',
          900: '#060E16',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}

export default config
