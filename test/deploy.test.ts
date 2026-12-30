import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import loadImage from '../image-loader.js';

const read = (file: string) => readFileSync(path.join(process.cwd(), file), 'utf8');

afterEach(() => vi.unstubAllEnvs());

// Three files have to name the same ten sites, or a deploy ships one of them wrongly or not at all.
describe('the ten sites of a deploy', () => {
    const sites = (/^SITES=\((.*)\)$/m.exec(read('deploy.sh'))?.[1] ?? '').split(' ');
    const hosting: { target: string; public: string }[] = JSON.parse(read('firebase.json')).hosting;
    const { projects, targets } = JSON.parse(read('.firebaserc'));

    it('are the same in deploy.sh, firebase.json and .firebaserc', () => {
        expect(sites).toHaveLength(10);
        expect(hosting.map(({ target }) => target).sort()).toEqual([...sites].sort());
        expect(Object.keys(targets[projects.default].hosting).sort()).toEqual([...sites].sort());
    });

    it('are each served from their own folder, on their own Hosting site', () => {
        for (const entry of hosting) expect(entry.public).toBe(`dist/${entry.target}`);
        for (const site of sites) expect(targets[projects.default].hosting[site]).toEqual([`bettercallsal-${site}`]);
    });

    it('are checked before anything is built', () => {
        const script = read('deploy.sh');
        expect(script.indexOf('\npnpm verify\n')).toBeGreaterThan(0);
        expect(script.indexOf('\npnpm verify\n')).toBeLessThan(script.indexOf('pnpm static'));
    });
});

describe('next.config.js', () => {
    const load = () => {
        const require = createRequire(import.meta.url);
        const file = path.join(process.cwd(), 'next.config.js');
        delete require.cache[file];
        return require(file) as { env: Record<string, string>; images: { unoptimized?: boolean; loader?: string } };
    };

    it('lets a deploy override a setting, and ignores variables that are not settings', () => {
        vi.stubEnv('selectedSite', 'wtf');
        vi.stubEnv('SOME_SECRET', 'secret');
        const { env } = load();
        expect(env.selectedSite).toBe('wtf');
        expect(Object.keys(env).sort()).toEqual(Object.keys(JSON.parse(read('next.config.env.json'))).sort());
    });

    it('serves images from the CDN unless a build asks for local ones', () => {
        vi.stubEnv('localImages', 'false');
        expect(load().images.loader).toBe('custom');
        vi.stubEnv('localImages', 'true');
        expect(load().images).toEqual({ unoptimized: true });
    });
});

it('asks the CDN for webp, except for animations', () => {
    const image = (src: string) => loadImage({ src, width: 100, quality: 75 });
    expect(image('/images/biz/sal.png')).toBe('https://cdn.typedefinc.com/bcs/images/biz/sal.webp');
    expect(image('/images/biz/sal.gif')).toBe('https://cdn.typedefinc.com/bcs/images/biz/sal.gif');
    expect(image('/images/biz/sal.webm')).toBe('https://cdn.typedefinc.com/bcs/images/biz/sal.webm');
});
