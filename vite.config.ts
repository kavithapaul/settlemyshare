import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
// Relative base works for any repository name. Override with BASE_PATH if needed.
export default defineConfig({ plugins: [react()], base: process.env.BASE_PATH || './' });
