import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, expect, it, vi } from 'vitest';
import { config, defaultSiteMap } from '@/constants';
import { SitesDataProvider, useSiteContext } from '@/providers/sites';
import type { BaseContentItem } from '@/types';

// Switching site with a hotkey: the build's own content is there, the rest is fetched once from the CDN.

const own = [{ name: 'Own', slug: 'own', contentType: 'youtube', site: 'biz' }] as BaseContentItem[];
const item = { name: 'Harjo', contentId: '1', thumb: 't.png', site: 'rocks', slug: 'harjo' };
const answers = vi.fn();

beforeEach(() => {
    answers.mockReset();
    vi.stubGlobal('fetch', answers);
});

const render = () =>
    renderHook(() => useSiteContext(), {
        wrapper: ({ children }: { children: ReactNode }) => (
            <SitesDataProvider defaultSite="biz" defaultSiteMap={defaultSiteMap} defaultContent={own}>
                {children}
            </SitesDataProvider>
        ),
    });

it('starts on the site of the build, with its content and no request', () => {
    const { result } = render();
    expect(result.current.selectedSite).toBe('biz');
    expect(result.current.contentMap.biz).toEqual(own);
    expect(answers).not.toHaveBeenCalled();
});

it('fetches another site once, and remembers it', async () => {
    answers.mockImplementation(async () => Response.json({ items: [{ ...item, contentType: 'youtube' }] }));
    const { result } = render();
    act(() => result.current.setSelectedSite('rocks'));
    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(answers).toHaveBeenCalledWith(`${config.contentUrl}/content-rocks.json`);
    expect(result.current.contentMap.rocks.map(({ slug }) => slug)).toEqual(['harjo']);
    expect(result.current.contentMap.biz).toEqual(own);

    act(() => result.current.setSelectedSite('biz'));
    act(() => result.current.setSelectedSite('rocks'));
    expect(result.current.loading).toBe(false);
    expect(answers).toHaveBeenCalledTimes(1);
});

it('keeps the Unity files of a fetched game', async () => {
    const unity = { dataUrl: 'd', frameworkUrl: 'f', codeUrl: 'c', assetsUrl: null };
    answers.mockImplementation(async () => Response.json({ items: [{ ...item, contentType: 'game', ...unity }] }));
    const { result } = render();
    act(() => result.current.setSelectedSite('games'));
    await waitFor(() => expect(result.current.contentMap.games).toHaveLength(1));
    expect(result.current.contentMap.games[0]).toMatchObject(unity);
});

it('asks for nothing when the site is under construction, or already shown', () => {
    const { result } = render();
    act(() => result.current.setSelectedSite('biz'));
    act(() => result.current.setSelectedSite('construction'));
    expect(result.current.selectedSite).toBe('construction');
    expect(result.current.loading).toBe(false);
    expect(answers).not.toHaveBeenCalled();
});

it('cannot be used outside its provider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => renderHook(() => useSiteContext())).toThrow('SiteProvider');
});
