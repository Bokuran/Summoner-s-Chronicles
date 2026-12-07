import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import {assetStudioPlugin} from './scripts/asset-studio-server.mjs';
export default defineConfig({ base: './', plugins: [react(), assetStudioPlugin()], server: { port: 5173, strictPort: true }, build: { target: 'es2022' } });
