/** Retro monochrome with one red. Red marks the main action and anything that needs attention. */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    colors: {
      transparent: 'transparent', current: 'currentColor',
      ink: '#100E0D',      // page
      coal: '#1C1918',     // raised surface
      rule: '#3D3734',     // borders on dark
      ash: 'var(--hint)',      // secondary text on dark
      paper: '#F1EADF',    // text on dark, ticket stock
      card: '#DDD3C3',     // second ticket stock, borders on paper
      lead: '#574E45',     // secondary text on paper
      red: '#C4121A',      // fills
      signal: 'var(--alarm)',   // red text on dark (passes 4.5:1)
    },
    fontFamily: { sans: ['"Archivo Variable"', 'Arial', 'sans-serif'], serif: ['"Newsreader Variable"', 'Georgia', 'serif'] },
    extend: { maxWidth: { page: '80rem' }, screens: { xs: '420px' } },
  },
};
