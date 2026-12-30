import viewportMedia from './scripts/viewport-media.mjs';
import tailwindcss from 'tailwindcss';
import autoprefixer from 'autoprefixer';
export default {
  plugins: [tailwindcss(), viewportMedia(), autoprefixer()],
};
