import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://ovavis.com',
  devToolbar: { enabled: false },
  server: { host: '127.0.0.1', port: 4322 },
});
