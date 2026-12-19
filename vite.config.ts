/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: false,
    // 날짜가 시간대 때문에 밀리지 않는지 확인하려고 한국 시간대로 고정한다.
    env: { TZ: 'Asia/Seoul' },
  },
});
