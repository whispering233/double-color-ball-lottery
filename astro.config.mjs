import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';

// BASE_PATH 由构建环境注入：GitHub Pages 项目站点为 /<repo>/，Cloudflare Pages 为 /
const rawBase = process.env.BASE_PATH ?? '/';
const base = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;

export default defineConfig({
  site: process.env.SITE_URL || undefined,
  base,
  output: 'static',
  devToolbar: { enabled: false },
  build: { format: 'directory' },
  integrations: [preact()],
});
