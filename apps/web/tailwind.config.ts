import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        page: '#F6F7FB',
        card: '#FFFFFF',
        border: '#E6E8EF',
        primary: '#2457FF',
        secondary: '#7B61FF',
        text: '#151927',
        muted: '#667085',
        success: '#15B881',
        warning: '#F59E0B',
        danger: '#EF4444'
      },
      boxShadow: {
        card: '0 18px 55px rgba(21, 25, 39, 0.08)'
      },
      borderRadius: {
        card: '24px'
      }
    }
  },
  plugins: []
};

export default config;
