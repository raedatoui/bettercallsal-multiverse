import { expect, test } from '@playwright/test';

test('the home page loads without errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/');
    await expect(page).toHaveTitle('Better Call Sal');
    await expect(page.locator('#main')).toHaveClass(/\bbiz\b/);
    expect(errors).toEqual([]);
});

test('a hotkey switches to another site', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#main')).toHaveClass(/\bbiz\b/);
    await page.keyboard.press('r');
    await expect(page.locator('#main')).toHaveClass(/\brocks\b/);
});

// This address only works through the rewrites in firebase.json.
test('/linktree opens', async ({ page }) => {
    expect((await page.goto('/linktree'))?.status()).toBe(200);
    await expect(page.getByRole('link').first()).toBeVisible();
});
