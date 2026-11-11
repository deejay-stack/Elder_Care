import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

const password =
    process.env.E2E_DEMO_PASSWORD ??
    readFileSync('.env', 'utf8')
        .match(/^DEMO_PASSWORD=(.+)$/m)?.[1]
        .trim();
async function login(page: Page, role: string) {
    await page.goto('/login');
    await page
        .getByLabel('Email address')
        .fill(`${role}@eldercare.example.test`);
    await page.getByLabel('Password', { exact: true }).fill(password!);
    await page.getByRole('button', { name: 'Log in', exact: true }).click();
    await expect(page).toHaveURL(/\/(dashboard|admin)$/);
    await expect(page.locator('h1').first()).toBeVisible();
}

test('public information, database search, empty state and enlarged text', async ({
    page,
}) => {
    test.setTimeout(60_000);
    for (const path of [
        '/about',
        '/how-it-works',
        '/faq',
        '/contact',
        '/privacy',
        '/terms',
    ]) {
        expect((await page.goto(path))?.status()).toBe(200);
        await expect(page.locator('h1')).toBeVisible();
        expect(
            (
                await new AxeBuilder({ page })
                    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
                    .analyze()
            ).violations,
        ).toEqual([]);
    }
    await page.goto('/caregivers');
    await page.getByLabel('Caregiver name').fill('Lina');
    await page.getByLabel('Area in Bohol').fill('Buenavista');
    await page
        .getByRole('button', { name: 'Search caregivers', exact: true })
        .click();
    await expect(
        page.getByRole('heading', {
            name: 'Demo Caregiver — Lina',
            exact: true,
        }),
    ).toBeVisible();
    await page.getByLabel('Caregiver name').fill('NoSuchSyntheticProfessional');
    await page
        .getByRole('button', { name: 'Search caregivers', exact: true })
        .click();
    await expect(
        page.getByRole('heading', {
            name: 'No caregivers match these choices.',
            exact: true,
        }),
    ).toBeVisible();
    await page.setViewportSize({ width: 375, height: 900 });
    await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
    expect(
        await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
        ),
    ).toBe(true);
});

test('network interruption blocks message submission and durable history survives reconnection', async ({
    page,
    context,
}) => {
    test.skip(!password, 'Local synthetic credentials required.');
    await login(page, 'family');
    await page.goto('/messages');
    await page.locator('a[href^="/messages/"]').first().click();
    await expect(page.getByLabel('Your message')).toBeVisible();
    await expect(
        page.getByText('Live updates connected', { exact: true }),
    ).toBeVisible();
    const message = `Synthetic reconnect verification ${Date.now()}`;
    await page.getByLabel('Your message').fill(message);
    await context.setOffline(true);
    await expect(page.getByRole('alert')).toContainText('You are offline.');
    await expect(
        page.getByRole('button', { name: 'Send message', exact: true }),
    ).toBeDisabled();
    await context.setOffline(false);
    await expect(page.getByRole('alert')).toHaveCount(0);
    await expect(
        page.getByText('Live updates connected', { exact: true }),
    ).toBeVisible();
    await page
        .getByRole('button', { name: 'Send message', exact: true })
        .click();
    await expect(page.getByText(message, { exact: true })).toBeVisible();
    await page.reload();
    await expect(page.getByText(message, { exact: true })).toBeVisible();
});

test('administrator report filtering, CSV download, print layout and notification read states', async ({
    page,
}) => {
    test.skip(!password, 'Local synthetic credentials required.');
    await login(page, 'admin');
    await page.goto('/admin/reports');
    await page.getByLabel('From date').fill('2026-01-01');
    await page.getByLabel('Through date').fill('2027-12-31');
    await page.getByRole('button', { name: 'Apply report filters' }).click();
    await expect(page).toHaveURL(/from=2026-01-01/);
    const [download] = await Promise.all([
        page.waitForEvent('download'),
        page.getByRole('link', { name: 'Export CSV' }).click(),
    ]);
    expect(download.suggestedFilename()).toContain(
        'care-appointments-2026-01-01-2027-12-31.csv',
    );
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('#care-sidebar')).toBeHidden();
    await expect(page.getByRole('table')).toBeVisible();
    await page.emulateMedia({ media: 'screen' });
    await page.goto('/notifications');
    await page.getByRole('button', { name: 'Mark all as read' }).click();
    await expect(
        page.getByText('Notification status updated.', { exact: true }),
    ).toBeVisible();
    await expect(
        page.getByRole('button', { name: 'Mark unread', exact: true }).first(),
    ).toBeVisible();
    await page
        .getByRole('button', { name: 'Mark unread', exact: true })
        .first()
        .click();
    await expect(
        page.getByRole('button', { name: 'Mark read', exact: true }).first(),
    ).toBeVisible();
});
