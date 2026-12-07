import { ServerResponse } from 'node:http';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, process.cwd(), '');
    const target = env.API_PROXY_TARGET || `http://127.0.0.1:${env.PORT || 5000}`;
    const proxy = {
        '/api': {
            target,
            changeOrigin: false,
            configure(proxyServer) {
                proxyServer.on('error', (_error, _request, response) => {
                    if (!(response instanceof ServerResponse) || response.headersSent || response.writableEnded) return;

                    const message = env.API_PROXY_TARGET
                        ? 'Could not reach the BrainBites API. Check API_PROXY_TARGET and try again.'
                        : 'Could not reach the BrainBites API. Run npm run server in a separate terminal and try again.';
                    response.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
                    response.end(JSON.stringify({ error: message }));
                });
            }
        }
    };

    return {
        plugins: [react()],
        server: { port: 5173, open: true, proxy },
        preview: { proxy }
    };
});
