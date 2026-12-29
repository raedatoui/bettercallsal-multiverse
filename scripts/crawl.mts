import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const startUrls = [
    'https://bettercallsal.biz',
    'https://bettercallsal.rocks',
    'https://bettercallsal.fit',
    'https://bettercallsal.art',
    'https://bettercallsal.games',
    'https://bettercallsal.construction',
    'https://bettercallsal.gallery',
    'https://bettercallsal.fans',
];

const run = async () => {
    const browser = await chromium.launch();
    const page = await browser.newPage();
    // A Set also visits entries added while it is being iterated, so it doubles as the crawl queue.
    const queue = new Set(startUrls.map((url) => new URL(url).href));
    const results: { title: string; url: string }[] = [];

    for (const url of queue) {
        try {
            await page.goto(url);
            const loadedUrl = new URL(page.url());
            await page.waitForTimeout(1000);
            console.log(await page.locator('.textFitted').count());
            const title = await page.title();
            console.log(`Title of ${loadedUrl.href} is '${title}'`);
            results.push({ title, url: loadedUrl.href });

            // Queue the links that stay on the same host.
            const hrefs = await page.locator('a[href]').evaluateAll((anchors) => anchors.map((a) => a.getAttribute('href') ?? ''));
            for (const href of hrefs) {
                if (!URL.canParse(href, loadedUrl)) continue;
                const link = new URL(href, loadedUrl);
                link.hash = '';
                if (link.hostname === loadedUrl.hostname) queue.add(link.href);
            }
        } catch (err) {
            console.error(`Failed to crawl ${url}`, err);
            process.exitCode = 1;
        }
    }

    await browser.close();
    await mkdir('storage', { recursive: true });
    await writeFile('storage/crawl.json', JSON.stringify(results, null, 4));
};

await run();
