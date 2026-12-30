import { afterEach, describe, expect, it, vi } from 'vitest';
import { defaultSiteMap, URL_MAP } from '@/constants';
import { buildSite, buildSiteSlugs, readAllContent, readSiteContent } from '@/lib/content';
import { isGame, SiteKeyValidator } from '@/types';

// The content files are written by scripts and by hand, and nothing else checks them before a deploy.
// Reading a site parses every one of its items, so a broken item fails here by name.

afterEach(() => vi.unstubAllEnvs());

const sites = SiteKeyValidator.options;

describe.each(sites.filter((site) => site !== 'construction'))('content of %s', (site) => {
    it('is valid, and every slug can be an address', async () => {
        const items = await readSiteContent(site);
        expect(items.length).toBeGreaterThan(0);
        const slugs = items.map(({ slug }) => slug);
        expect(slugs.filter((slug, i) => slugs.indexOf(slug) !== i)).toEqual([]);
        expect(slugs.filter((slug) => !/^[a-z0-9][a-z0-9-]*$/.test(slug))).toEqual([]);
    });

    // wtf is every other site's content mashed together, so its items keep the site they came from.
    if (site !== 'wtf')
        it('belongs to that site', async () => {
            expect((await readSiteContent(site)).filter((item) => item.site !== site)).toEqual([]);
        });
});

it('construction has no content', async () => {
    expect(await readSiteContent('construction')).toEqual([]);
});

it('games keep the Unity files that they are loaded from', async () => {
    const games = (await readAllContent()).filter(isGame);
    expect(games.length).toBeGreaterThan(0);
    expect(games.filter((game) => !game.dataUrl || !game.frameworkUrl || !game.codeUrl)).toEqual([]);
});

it('wtf carries everything that the other sites have', async () => {
    const wtf = new Set((await readSiteContent('wtf')).map(({ slug }) => slug));
    const others = (await Promise.all(sites.filter((site) => site !== 'wtf').map(readSiteContent))).flat();
    expect(others.filter(({ slug }) => !wtf.has(slug)).map(({ site, slug }) => `${site}: ${slug}`)).toEqual([]);
});

describe('left navigation', () => {
    // Only the pages that exist under src/app/(app), apart from the content pages checked below.
    const pages = ['/', '/e-cards', '/audio'];

    it.each(sites)('of %s leads somewhere', async (site) => {
        // A site shows its own content; wtf and construction borrow links from the others.
        const items = site === 'wtf' || site === 'construction' ? await readAllContent() : await readSiteContent(site);
        const known = new Set([
            ...pages,
            ...items.map(({ contentType, slug }) => `/${URL_MAP[contentType]}/${slug}`),
            ...items.map(({ category }) => `/category/${category}`),
        ]);
        const dead = defaultSiteMap[site].leftNav.items.filter(({ path }) => path !== null && !known.has(path));
        expect(dead.map(({ name, path }) => `${name}: ${path}`)).toEqual([]);
    });
});

describe('the site of a build', () => {
    it('comes from selectedSite, and an unknown one stops the build', () => {
        vi.stubEnv('selectedSite', 'rocks');
        expect(buildSite()).toBe('rocks');
        vi.stubEnv('selectedSite', 'fans');
        expect(() => buildSite()).toThrow();
    });

    it('gives the slugs of the wanted types only', async () => {
        vi.stubEnv('selectedSite', 'world');
        const games = await buildSiteSlugs(['game']);
        const all = await buildSiteSlugs(['game', 'youtube']);
        expect(games.length).toBeGreaterThan(0);
        expect(all.length).toBeGreaterThan(games.length);
        expect(await buildSiteSlugs(['image'])).toEqual([]);
    });
});
