import { defineConfig } from 'vite';

export default defineConfig({
    root: '.',
    server: {
        port: 3000,
        open: true
    },
    // Treat phaser.min.js as a static asset, don't try to bundle it
    optimizeDeps: {
        exclude: ['phaser']
    }
});
