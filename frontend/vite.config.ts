import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
export default defineConfig({
  plugins: [react({ jsxImportSource: '@leonida/i18n' }), {
    name: 'leonida-local-jsx-runtime',
    configResolved(config) {
      // O plugin React inclui seu runtime na pré-compilação. Nosso runtime é código local:
      // pré-compilá-lo criaria outra cópia do estado de idioma durante o desenvolvimento.
      config.optimizeDeps.include = config.optimizeDeps.include?.filter(id => !id.startsWith('@leonida/i18n/'));
    },
  }],
  resolve: { alias: { '@leonida/i18n': fileURLToPath(new URL('./src/i18n', import.meta.url)) } },
  optimizeDeps: { exclude: ['@leonida/i18n/jsx-runtime', '@leonida/i18n/jsx-dev-runtime'] },
  server: { port: 5174, strictPort: true, proxy: { '/api': 'http://127.0.0.1:8080' } },
});
