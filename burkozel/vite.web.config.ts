import vue from '@vitejs/plugin-vue';
import autoprefixer from 'autoprefixer';
import { fileURLToPath } from 'node:url';
import tailwind from 'tailwindcss';
import { defineConfig } from 'vite';

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));

/**
 * The Bura web site: Vue 3 + Tailwind in web/, sharing the game engine, online
 * client, texts and table geometry with the phone apps (src/, imported as @core).
 */
export default defineConfig({
  root: here('./web'),
  publicDir: here('./public'),
  base: '/',
  plugins: [vue()],
  resolve: {
    alias: { '@core': here('./src') },
  },
  css: {
    postcss: {
      plugins: [tailwind({ config: here('./web/tailwind.config.js') }), autoprefixer()],
    },
  },
  build: {
    outDir: here('./web-dist'),
    emptyOutDir: true,
    target: 'es2020',
    assetsInlineLimit: 0,
  },
  worker: { format: 'es' },
  server: { port: 5174, host: true },
  preview: { port: 4174 },
});
