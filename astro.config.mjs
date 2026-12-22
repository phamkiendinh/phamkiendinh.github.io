// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://phamkiendinh.github.io',
  integrations: [sitemap()],
  // The styles are small (about 4 KB compressed). Inside the page, they don't hold up the first paint.
  build: { inlineStylesheets: 'always' },
});
