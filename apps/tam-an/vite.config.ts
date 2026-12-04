import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `npm run build:single` gói toàn bộ app (cả font) vào một file HTML duy nhất,
// mở trực tiếp trên điện thoại hoặc gửi qua Zalo để lãnh đạo xem thử, không cần máy chủ.
export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), ...(mode === 'single' ? [viteSingleFile()] : [])],
  build: { outDir: mode === 'single' ? 'dist-single' : 'dist' },
  server: { proxy: { '/api': 'http://localhost:8787' } },
}));
