import { defineConfig } from 'astro/config';
import situs from './src/situs.mjs';

export default defineConfig({ site: situs.asal, base: situs.dasar, trailingSlash: 'always', output: 'static', devToolbar: { enabled: false } });
