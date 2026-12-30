import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const folder = (path: string) => fileURLToPath(new URL(path, import.meta.url));

// Unit tests: `pnpm test`. Browser tests are in e2e/ and run in Docker: `pnpm stack:test`.
export default defineConfig({
    resolve: { alias: { '@': folder('./src'), src: folder('./src'), scripts: folder('./scripts') } },
    test: {
        environment: 'jsdom',
        include: ['test/**/*.test.{ts,tsx}'],
        // What next.config.js puts into a build. src/constants.ts refuses to load without it.
        env: JSON.parse(readFileSync(folder('./next.config.env.json'), 'utf8')),
        unstubGlobals: true,
        restoreMocks: true,
    },
});
