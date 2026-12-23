import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import offline from './integrations/offline';

// SITE_BASE lets the same build run under a sub-path, for example "/Selffitness/".
export default defineConfig({
  base: process.env.SITE_BASE ?? '/',
  trailingSlash: 'always',
  integrations: [mdx(), offline()],
});
