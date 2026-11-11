import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

const password =
    process.env.E2E_DEMO_PASSWORD ??
    readFileSync('.env', 'utf8')
        .match(/^DEMO_PASSWORD=(.+)$/m)?.[1]
        .trim();

test('landing uses local fonts, real imagery, text navigation and working discovery', async ({
    page,
}) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/');
    await expect(page.locator('h1')).toBeVisible();
    await page.evaluate(() =>
        Promise.all([
            document.fonts.load('400 16px Inter'),
            document.fonts.load('700 36px "Plus Jakarta Sans"'),
        ]),
    );
    expect(
        await page.evaluate(
            () =>
                document.fonts.check('400 16px Inter') &&
                document.fonts.check('700 36px "Plus Jakarta Sans"'),
        ),
    ).toBe(true);
    await expect(page.locator('h1')).toContainText('Compassionate care.');
    expect(
        await page
            .locator('h1')
            .evaluate((el) => getComputedStyle(el).fontFamily),
    ).toContain('Plus Jakarta Sans');
    expect(
        await page
            .locator('body')
            .evaluate((el) => getComputedStyle(el).fontFamily),
    ).toContain('Inter');
    const photo = page.locator('.care-hero-visual img');
    await expect(photo).toBeVisible();
    expect(
        await photo.evaluate(
            (el) =>
                (el as HTMLImageElement).complete &&
                (el as HTMLImageElement).naturalWidth > 0,
        ),
    ).toBe(true);
    await expect(page.locator('.care-hero-visual figcaption')).toContainText(
        'not platform caregivers',
    );
    await expect(page.locator('.care-public-desktop a svg')).toHaveCount(0);
    const primaryAction = page.locator('.redesign-hero .care-button').first();
    await primaryAction.hover();
    await expect(primaryAction).toHaveCSS(
        'background-color',
        'rgb(25, 87, 79)',
    );
    await page.evaluate(() => window.scrollTo(0, 500));
    await expect(page.locator('.care-public-header')).toHaveClass(
        /is-scrolled/,
    );
    await page.getByLabel('Caregiver name', { exact: true }).fill('Lina');
    await page.getByRole('button', { name: 'Find care', exact: true }).click();
    await expect(page).toHaveURL(/\/caregivers\?q=Lina/);
    await expect(
        page.locator('.caregiver-tile').filter({ hasText: 'Lina' }),
    ).toBeVisible();
    const caregiverCard = page.locator('.caregiver-tile').first();
    await caregiverCard.hover();
    await expect(caregiverCard).toHaveCSS(
        'transform',
        'matrix(1, 0, 0, 1, 0, -2)',
    );
    expect(errors).toEqual([]);
});

for (const role of ['family', 'caregiver', 'admin']) {
    test(`${role} redesign preserves database summaries and labelled collapsible navigation`, async ({
        page,
    }) => {
        test.skip(!password, 'Synthetic local credentials required.');
        test.setTimeout(75_000);
        const errors: string[] = [];
        page.on('pageerror', (error) => errors.push(error.message));
        await page.setViewportSize({ width: 1440, height: 1000 });
        await page.goto('/login');
        await page
            .getByLabel('Email address')
            .fill(`${role}@eldercare.example.test`);
        await page.getByLabel('Password', { exact: true }).fill(password!);
        const dashboardResponse = page.waitForResponse(
            (response) =>
                /\/(dashboard|admin)$/.test(response.url()) &&
                response.request().method() === 'GET' &&
                response.headers()['x-inertia'] === 'true',
        );
        await page.getByRole('button', { name: 'Log in', exact: true }).click();
        await expect(page).toHaveURL(/\/(dashboard|admin)$/);
        await page.evaluate(() => document.fonts.ready);
        const response = await dashboardResponse;
        expect(response.status()).toBe(200);
        const values = (await response.json()).props.statistics.map(
            (s: { value: number }) => s.value.toLocaleString(),
        );
        await expect(page.locator('.care-stat strong')).toHaveText(values);
        await expect(
            page.getByRole('heading', { name: 'Your latest updates' }),
        ).toBeVisible();
        const nav = page.locator('#care-sidebar nav');
        for (const link of await nav.getByRole('link').all())
            await expect(link.locator('svg')).toBeVisible();
        await page
            .getByRole('button', { name: 'Collapse sidebar', exact: true })
            .click();
        await expect(page.locator('.care-shell')).toHaveClass(/is-compact/);
        expect(
            await page
                .locator('#care-sidebar')
                .evaluate((el) => Math.round(el.getBoundingClientRect().width)),
        ).toBe(88);
        await expect(
            nav.getByRole('link', { name: 'Overview', exact: true }),
        ).toBeVisible();
        await page
            .getByRole('button', { name: 'Expand sidebar', exact: true })
            .click();
        await expect(page.locator('.care-shell')).not.toHaveClass(/is-compact/);
        for (const width of [375, 768, 1024, 1440]) {
            await page.setViewportSize({ width, height: 1000 });
            expect(
                await page.evaluate(
                    () => document.documentElement.scrollWidth <= innerWidth,
                ),
            ).toBe(true);
            await page.screenshot({
                path: `.tools/redesign-${role}-${width}.png`,
                fullPage: true,
                animations: 'disabled',
            });
        }
        expect(
            (
                await new AxeBuilder({ page })
                    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
                    .analyze()
            ).violations,
        ).toEqual([]);
        expect(errors).toEqual([]);
    });
}

test('landing reveal and reduced motion keep content usable at every viewport', async ({
    page,
}) => {
    test.setTimeout(90_000);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const width of [375, 768, 1024, 1440]) {
        await page.setViewportSize({ width, height: 1000 });
        await page.goto('/');
        await page.evaluate(() => document.fonts.ready);
        const cta = page.locator('.care-final-cta');
        await cta.scrollIntoViewIfNeeded();
        await expect(cta).toHaveCSS('opacity', '1');
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.screenshot({
            path: `.tools/redesign-landing-${width}.png`,
            fullPage: true,
            animations: 'disabled',
        });
        expect(
            await page.evaluate(
                () => document.documentElement.scrollWidth <= innerWidth,
            ),
        ).toBe(true);
        expect(
            (
                await new AxeBuilder({ page })
                    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
                    .analyze()
            ).violations,
        ).toEqual([]);
    }
});
