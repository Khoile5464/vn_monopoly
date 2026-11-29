import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// BASE_PATH: đường dẫn gốc khi triển khai dưới thư mục con (GitHub Pages: /<tên-repo>/).
export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  plugins: [react()],
  server: { port: 5173, strictPort: true },
});
