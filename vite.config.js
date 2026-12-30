import { defineConfig } from 'vite';

const legacyGoogleFontStylesheet =
  'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,500;12..96,600&display=swap';
const legacyGoogleFontImport = `@import url('${legacyGoogleFontStylesheet}');`;

function stripLegacyGoogleFontImport() {
  return {
    name: 'atmosfera-strip-legacy-google-font-import',
    enforce: 'pre',

    transform(code, id) {
      const normalizedId = id.replaceAll('\\', '/');
      if (!normalizedId.endsWith('/src/landing-v2.css')) return null;

      if (!code.includes(legacyGoogleFontImport)) return null;

      return {
        code: code.replace(legacyGoogleFontImport, ''),
        map: null,
      };
    },
  };
}

export default defineConfig({
  build: {
    rolldownOptions: {
      input: ['index.html', 'landing-page/index.html', 'menu-digital/index.html', 'sitio-multipagina/index.html', 'proyectos/dam/index.html'],
    },
  },
  plugins: [stripLegacyGoogleFontImport()],
});

