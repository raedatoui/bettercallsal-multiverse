import { expect, it } from 'vitest';
import { config, defaultSiteMap, isHotKey, keyMap, tickerList, URL_MAP } from '@/constants';
import { ContentTypeValidator, SiteKeyValidator } from '@/types';

it('has one hotkey for each site', () => {
    expect(Object.values(keyMap).sort()).toEqual([...SiteKeyValidator.options].sort());
});

it('takes only those keys as hotkeys', () => {
    expect(Object.keys(keyMap).every(isHotKey)).toBe(true);
    for (const key of [' ', 'Escape', 'B', 'z', '']) expect(isHotKey(key), JSON.stringify(key)).toBe(false);
});

it('has an address for every type of content', () => {
    expect(Object.keys(URL_MAP).sort()).toEqual([...ContentTypeValidator.options].sort());
});

it('describes each site under its own name', () => {
    expect(Object.keys(defaultSiteMap).sort()).toEqual([...SiteKeyValidator.options].sort());
    for (const [key, site] of Object.entries(defaultSiteMap)) expect(site.name).toBe(key);
});

it('shows in the ticker only the sites that ask for it', () => {
    const shown = tickerList.map(([key]) => key);
    expect(shown).toContain('biz');
    expect(shown).not.toContain('wtf');
});

it('turns the text settings of a build into real values', () => {
    expect(config.selectedSite).toBe('biz');
    expect(config.gtagEnabled).toBe(false);
    expect(config.experiments).toBe(true);
});
