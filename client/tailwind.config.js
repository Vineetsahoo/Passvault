/** Retro monochrome with one red. Red marks the main action and anything that needs attention. */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    colors: {
      transparent: 'transparent', current: 'currentColor',
      ink: '#111111',      // page
      coal: '#1B1B1A',     // raised surface
      rule: '#3A3A38',     // borders on dark
      ash: '#A9A9A3',      // secondary text on dark
      paper: '#F9F9F7',    // text on dark, ticket stock
      card: '#E5E5E0',     // second ticket stock, borders on paper
      lead: '#55554F',     // secondary text on paper
      red: '#CC0000',      // fills
      signal: '#FF5A4F',   // red text on dark (passes 4.5:1)
    },
    fontFamily: { sans: ['"Archivo Variable"', 'Arial', 'sans-serif'] },
    extend: { maxWidth: { page: '80rem' }, screens: { xs: '420px' } },
  },
};
