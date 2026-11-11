import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

for (const width of [375, 768, 1024, 1440]) {
    test(`public frontend renders at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        const response = await page.goto('/');
        expect(response?.status()).toBe(200);
        await expect(page.locator('h1')).toBeVisible();
        const fits = await page.evaluate(
            () => document.documentElement.scrollWidth <= window.innerWidth,
        );
        expect(fits).toBe(true);
    });
}

test('authentication pages render and private dashboard requires login', async ({
    page,
}) => {
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByLabel('Email address')).toBeVisible();
    await expect(page.getByLabel('Password', { exact: true })).toBeVisible();
    const remember = page.getByRole('checkbox', { name: 'Remember me' });
    await remember.focus();
    await page.keyboard.press('Space');
    await expect(remember).toBeChecked();
    const checkbox = await remember.boundingBox();
    expect(checkbox?.width).toBe(24);
    expect(checkbox?.height).toBe(24);
    const accessibility = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze();
    expect(accessibility.violations).toEqual([]);
    await page.goto('/register');
    await expect(page.getByLabel('Confirm password')).toBeVisible();
    await page.goto('/forgot-password');
    await expect(page.getByLabel('Email address')).toBeVisible();
});
