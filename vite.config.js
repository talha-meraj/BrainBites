import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, process.cwd(), '');
    const target = env.API_PROXY_TARGET || `http://localhost:${env.PORT || 5000}`;
    const proxy = { '/api': { target, changeOrigin: false } };

    return {
        plugins: [react()],
        server: { port: 5173, open: true, proxy },
        preview: { proxy }
    };
});
