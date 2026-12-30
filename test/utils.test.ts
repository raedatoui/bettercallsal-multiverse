import { describe, expect, it } from 'vitest';
import { defaultSiteMap } from '@/constants';
import type { BaseContentItem, ContentMap, GameContentItem } from '@/types';
import { findCategory, findContent, findContentFomStore, findGame } from '@/utils/find';
import shuffleList from '@/utils/shuffle-list';
import slugify from '@/utils/slugify';
import { convertObjectToCsvString, parseCsv, ValidationException } from '../scripts/csv';

describe('slugify', () => {
    it.each([
        ['Better Call Sal!', 'better-call-sal'],
        ['  Café   Olé  ', 'cafe-ole'],
        ['TV & FILM', 'tv-film'],
        ['already-a-slug', 'already-a-slug'],
        ['100% Sal', '100-sal'],
    ])('%s', (name, slug) => {
        expect(slugify(name)).toBe(slug);
    });
});

describe('shuffleList', () => {
    it('keeps every item and leaves the original alone', () => {
        const list = Array.from({ length: 50 }, (_, i) => i);
        const shuffled = shuffleList(list);
        expect(list).toEqual(Array.from({ length: 50 }, (_, i) => i));
        expect([...shuffled].sort((a, b) => a - b)).toEqual(list);
    });

    it('takes an empty list', () => {
        expect(shuffleList([])).toEqual([]);
    });
});

describe('finding content', () => {
    const video = { name: 'Clip', contentId: 'yt1', contentType: 'youtube', slug: 'clip', site: 'biz' } as BaseContentItem;
    const game = { name: 'Sal-Man', contentId: 'g1', contentType: 'game', slug: 'sal-man', site: 'games' } as GameContentItem;
    const map = { biz: [video], games: [game], art: [] } as unknown as ContentMap;

    it('finds content by its slug, not its ID', () => {
        expect(findContent([video, game], 'clip')).toBe(video);
        expect(findContent([video, game], 'yt1')).toBeNull();
    });

    it('finds a game by its ID, and never something that is not a game', () => {
        expect(findGame([video, game], 'g1')).toBe(game);
        expect(findGame([video, game], 'yt1')).toBeNull();
    });

    it('looks through every site', () => {
        expect(findContentFomStore(map, 'sal-man')).toBe(game);
        expect(findContentFomStore(map, 'nothing')).toBeNull();
    });

    it('finds the navigation entry of a category', () => {
        expect(findCategory(defaultSiteMap.art, 'classical')?.path).toBe('/category/classical');
        expect(findCategory(defaultSiteMap.art, 'nothing')).toBeNull();
    });
});

describe('the CSV sheets behind the content', () => {
    it('names columns in camel case and skips empty lines', () => {
        expect(parseCsv('Name, Quote Link \n"Sal, Esq.",https://example.com\n\nKim,\n')).toEqual([
            { name: 'Sal, Esq.', quoteLink: 'https://example.com' },
            { name: 'Kim', quoteLink: '' },
        ]);
    });

    it('refuses a row with a missing column, and says which', () => {
        let error: unknown;
        try {
            parseCsv('name,link\nSal,a\nKim\n');
        } catch (thrown) {
            error = thrown;
        }
        expect(error).toBeInstanceOf(ValidationException);
        expect((error as ValidationException).messageArr).toMatchObject([{ row: 2, originalRow: { name: 'Kim' } }]);
    });

    it('reads back what it wrote', () => {
        const rows = [{ name: 'Sal, "the" lawyer', link: 'a' }];
        expect(parseCsv(convertObjectToCsvString(rows))).toEqual(rows);
    });
});
