import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

export default defineConfig({
  plugins: [svelte()],
  publicDir: 'public',
  build: {
    rollupOptions: {
      output: {
        // Ensure service worker is included in build
        entryFileNames: 'assets/[name].[hash].js',
        chunkFileNames: 'assets/[name].[hash].js',
        assetFileNames: 'assets/[name].[hash].[ext]'
      }
    }
  },
  server: {
    host: '0.0.0.0',
    port: 5175,
    strictPort: true,
    https: false,
    proxy: {
      '/api': {
        target: 'http://192.168.0.11:3001',
        changeOrigin: true,
        secure: false
      }
    }
  }
});


