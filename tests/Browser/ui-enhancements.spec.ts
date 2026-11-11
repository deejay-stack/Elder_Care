import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type Cookie } from '@playwright/test';
import { readFileSync } from 'node:fs';

const password =
    process.env.E2E_DEMO_PASSWORD ??
    readFileSync('.env', 'utf8')
        .match(/^DEMO_PASSWORD=(.+)$/m)?.[1]
        .trim();
test.setTimeout(60_000);
const sessions = new Map<string, Cookie[]>();
async function login(page: Page, role = 'family') {
    const cookies = sessions.get(role);
    if (cookies) {
        await page.context().addCookies(cookies);
        await page.goto(role === 'admin' ? '/admin' : '/dashboard');
        if (new URL(page.url()).pathname !== '/login') {
            await expect(page.locator('h1').first()).toBeVisible();
            return;
        }
        sessions.delete(role);
    }
    await page.goto('/login');
    await page
        .getByLabel('Email address')
        .fill(`${role}@eldercare.example.test`);
    await page.getByLabel('Password', { exact: true }).fill(password!);
    await page.getByRole('button', { name: 'Log in', exact: true }).click();
    await expect(page).toHaveURL(/\/(dashboard|admin)$/);
    await expect(page.locator('h1').first()).toBeVisible();
    sessions.set(role, await page.context().cookies());
}
async function requestForm(page: Page) {
    await page.goto('/caregivers?q=Lina');
    await page
        .getByRole('link', { name: 'View profile', exact: false })
        .first()
        .click();
    await page.getByRole('link', { name: 'Request care', exact: true }).click();
    await expect(
        page.getByRole('button', { name: 'Submit care request', exact: true }),
    ).toBeVisible();
}
async function axe(page: Page) {
    expect(
        (
            await new AxeBuilder({ page })
                .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
                .analyze()
        ).violations,
    ).toEqual([]);
}

test('text-only public navigation, active link and mobile drawer remain accessible', async ({
    page,
}) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/about');
    const navigation = page.getByRole('navigation', {
        name: 'Main navigation',
    });
    for (const link of await navigation.getByRole('link').all())
        await expect(link.locator('svg')).toHaveCount(0);
    await expect(
        navigation.getByRole('link', { name: 'About us', exact: true }),
    ).toHaveAttribute('aria-current', 'page');
    await axe(page);
    await page.setViewportSize({ width: 375, height: 900 });
    const trigger = page.getByRole('button', { name: 'Open main navigation' });
    await trigger.click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await axe(page);
    await page
        .getByRole('dialog')
        .getByRole('link', { name: 'How it works', exact: true })
        .click();
    await expect(page).toHaveURL(/\/how-it-works$/);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await trigger.click();
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
});

test('mobile workspace drawer traps focus, closes on backdrop and follows navigation', async ({
    page,
}) => {
    test.skip(!password, 'Local synthetic credentials required.');
    await page.setViewportSize({ width: 375, height: 900 });
    await login(page);
    const trigger = page.getByRole('button', {
        name: 'Open navigation',
        exact: true,
    });
    await trigger.click();
    const drawer = page.getByRole('dialog');
    await expect(drawer).toBeVisible();
    const links = drawer
        .getByRole('navigation', { name: 'Workspace navigation' })
        .getByRole('link');
    for (const link of await links.all())
        await expect(link.locator('svg')).toBeVisible();
    for (let i = 0; i < 18; i++) {
        await page.keyboard.press('Tab');
        expect(
            await drawer.evaluate((el) => el.contains(document.activeElement)),
        ).toBe(true);
    }
    await axe(page);
    await page.mouse.click(367, 450);
    await expect(drawer).toHaveCount(0);
    await expect(trigger).toBeFocused();
    await trigger.click();
    await drawer
        .getByRole('link', { name: 'Appointments', exact: true })
        .click();
    await expect(page).toHaveURL(/\/appointments$/);
    await expect(drawer).toHaveCount(0);
    await trigger.click();
    await expect(
        drawer.getByRole('link', { name: 'Appointments', exact: true }),
    ).toHaveAttribute('aria-current', 'page');
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
});

test('account and notification menus expose keyboard actions and saved unread state', async ({
    page,
}) => {
    test.skip(!password, 'Local synthetic credentials required.');
    await login(page);
    const account = page.getByRole('button', { name: /Account menu for/ });
    await account.focus();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('menu')).toBeVisible();
    await axe(page);
    await page
        .getByRole('menuitem', { name: 'Password & security', exact: true })
        .click();
    await expect(page).toHaveURL(/\/user\/confirm-password$/);
    await page.getByLabel('Password', { exact: true }).fill(password!);
    await page
        .getByRole('button', { name: 'Confirm password', exact: true })
        .click();
    await expect(page).toHaveURL(/\/settings\/security$/);
    await page
        .getByRole('button', { name: /Notifications, \d+ unread/ })
        .click();
    await expect(page.getByRole('menu')).toContainText('unread updates');
    await axe(page);
    await page
        .getByRole('menuitem', { name: 'View all notifications', exact: true })
        .click();
    await expect(page).toHaveURL(/\/notifications$/);
});

test('password visibility toggle supports keyboard interaction', async ({
    page,
}) => {
    await page.goto('/login');
    await page
        .getByLabel('Password', { exact: true })
        .fill('Synthetic-test-only!');
    const show = page.getByRole('button', {
        name: 'Show password',
        exact: true,
    });
    await show.focus();
    await page.keyboard.press('Space');
    await expect(page.getByLabel('Password', { exact: true })).toHaveAttribute(
        'type',
        'text',
    );
    await page.keyboard.press('Space');
    await expect(page.getByLabel('Password', { exact: true })).toHaveAttribute(
        'type',
        'password',
    );
    await axe(page);
});

test('skeleton loading reflects an actual pending navigation without shifting the page', async ({
    page,
}) => {
    test.skip(!password, 'Local synthetic credentials required.');
    await login(page);
    let release: (() => void) | undefined;
    await page.route('**/caregivers', async (route) => {
        if (route.request().headers()['x-inertia'])
            await new Promise<void>((resolve) => {
                release = resolve;
            });
        await route.continue();
    });
    await page
        .getByRole('navigation', { name: 'Workspace navigation' })
        .getByRole('link', { name: 'Find caregivers', exact: true })
        .click();
    try {
        await expect(page.locator('.care-loading-content')).toBeVisible();
        await expect(page.locator('#main-content')).toHaveAttribute(
            'aria-busy',
            'true',
        );
        await expect(page.locator('.care-content-pending')).toHaveAttribute(
            'inert',
            '',
        );
    } finally {
        release?.();
    }
    await expect(page).toHaveURL(/\/caregivers$/);
    await expect(page.locator('.care-loading-content')).toHaveCount(0);
});

test('availability dates and slots populate exact times, retain selection and expose inline errors', async ({
    page,
}) => {
    test.skip(!password, 'Local synthetic credentials required.');
    await login(page);
    await requestForm(page);
    await page.getByLabel('Elderly family member').selectOption({ index: 1 });
    const tomorrow = new Date(Date.now() + 86400_000 + 8 * 3600_000)
        .toISOString()
        .slice(0, 10);
    await page.getByLabel('Care date', { exact: true }).fill(tomorrow);
    await expect(
        page.getByRole('button', { name: '11:00 AM – 12:00 PM', exact: true }),
    ).toBeVisible();
    await page
        .getByRole('button', { name: '11:00 AM – 12:00 PM', exact: true })
        .click();
    await expect(
        page.getByLabel('Preferred start (Philippine time)'),
    ).toHaveValue(tomorrow + 'T11:00');
    await expect(
        page.getByLabel('Preferred end (Philippine time)'),
    ).toHaveValue(tomorrow + 'T12:00');
    await page.getByRole('button', { name: 'Next availability month' }).click();
    await expect(
        page.getByLabel('Preferred start (Philippine time)'),
    ).toHaveValue(tomorrow + 'T11:00');
    await page.setViewportSize({ width: 375, height: 900 });
    expect(
        await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
        ),
    ).toBe(true);
    await page.locator('form').evaluate((form) => {
        form.noValidate = true;
    });
    await page
        .getByRole('button', { name: 'Submit care request', exact: true })
        .click();
    await expect(
        page.getByText('Please check your information.', { exact: true }),
    ).toBeVisible();
    await expect(page.getByLabel('Type of assistance')).toHaveAttribute(
        'aria-invalid',
        'true',
    );
    await axe(page);
});

test('cancellation confirmation prevents a mutation when dismissed and restores focus', async ({
    page,
}) => {
    test.skip(!password, 'Local synthetic credentials required.');
    await login(page);
    await page.goto('/requests');
    await page
        .getByRole('link', { name: 'View details', exact: false })
        .first()
        .click();
    await page.getByLabel('Choose an action').selectOption('cancel');
    await page
        .getByLabel('Reason or coordination note')
        .fill('Synthetic confirmation dismissal test only.');
    let mutations = 0;
    page.on('request', (request) => {
        if (
            request.method() === 'PATCH' &&
            request.url().includes('/requests/')
        )
            mutations++;
    });
    const cancel = page.getByRole('button', {
        name: 'Cancel request',
        exact: true,
    });
    await cancel.click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(
        page.getByRole('button', { name: 'Go back', exact: true }),
    ).toBeFocused();
    await axe(page);
    await page.getByRole('button', { name: 'Go back', exact: true }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(cancel).toBeFocused();
    expect(mutations).toBe(0);
});

test('reduced motion and CPU-throttled mobile navigation stay usable', async ({
    page,
    context,
}, testInfo) => {
    test.skip(!password, 'Local synthetic credentials required.');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 375, height: 900 });
    await login(page);
    const session = await context.newCDPSession(page);
    await session.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await page.goto('/dashboard');
    await expect(page.locator('h1')).toBeVisible();
    expect(
        await page
            .locator('.care-page-head')
            .evaluate((el) => getComputedStyle(el).transform),
    ).toBe('none');
    const before = Date.now();
    await page
        .getByRole('button', { name: 'Open navigation', exact: true })
        .click();
    await expect(page.getByRole('dialog')).toBeVisible();
    const elapsed = Date.now() - before;
    expect(elapsed).toBeLessThan(2500);
    expect(
        await page
            .getByRole('dialog')
            .evaluate((el) => getComputedStyle(el).animationName),
    ).toBe('none');
    await testInfo.attach('mobile-navigation-timing', {
        body: JSON.stringify({
            viewport: 375,
            cpuThrottle: 4,
            drawerResponseMs: elapsed,
            physicalDevice: false,
        }),
        contentType: 'application/json',
    });
    await page.keyboard.press('Escape');
    await expect(
        page.getByRole('button', { name: 'Open navigation', exact: true }),
    ).toBeFocused();
    await session.send('Emulation.setCPUThrottlingRate', { rate: 1 });
});

test('qualification and verification navigation select only the intended active item', async ({
    page,
}) => {
    test.skip(!password, 'Local synthetic credentials required.');
    await login(page, 'caregiver');
    const nav = page.getByRole('navigation', { name: 'Workspace navigation' });
    await nav
        .getByRole('link', { name: 'Qualifications', exact: true })
        .click();
    await expect(page).toHaveURL(/\/caregiver\/profile#qualifications$/);
    await expect(
        nav.getByRole('link', { name: 'Qualifications', exact: true }),
    ).toHaveAttribute('aria-current', 'page');
    await expect(
        nav.getByRole('link', { name: 'My profile', exact: true }),
    ).not.toHaveAttribute('aria-current', 'page');
    await expect(
        page.getByRole('heading', {
            name: 'Qualifications and credentials',
            exact: true,
        }),
    ).toBeFocused();
    await page.getByRole('button', { name: 'Log out', exact: true }).click();
    await expect(page).toHaveURL(/\/$/);
    await login(page, 'admin');
    await nav
        .getByRole('link', { name: 'Verification requests', exact: true })
        .click();
    await expect(page).toHaveURL(/\/admin\/caregivers\?status=pending$/);
    await expect(nav.locator('[aria-current="page"]')).toHaveCount(1);
    await expect(
        nav.getByRole('link', { name: 'Verification requests', exact: true }),
    ).toHaveAttribute('aria-current', 'page');
    await page.goto('/admin/reports');
    const bar = page.locator('.care-bar-track').first();
    await expect(bar).toBeVisible();
    await bar.focus();
    await expect(page.getByRole('tooltip')).toContainText(
        'appointments in the selected date range',
    );
    await page.keyboard.press('Escape');
    await expect(page.getByRole('tooltip')).toHaveCount(0);
    await axe(page);
});

test('chat retry preserves drafts and incoming messages do not displace an older reading position', async ({
    page,
    browser,
}) => {
    test.skip(!password, 'Local synthetic credentials required.');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await login(page);
    await page.goto('/messages');
    await page.locator('a[href^="/messages/"]').first().click();
    await expect(page.getByLabel('Your message')).toBeVisible();
    const path = new URL(page.url()).pathname;
    const message = `Synthetic retry check ${Date.now()}`;
    let interrupted = false;
    await page.route('**/messages/*', (route) => {
        if (route.request().method() === 'POST' && !interrupted) {
            interrupted = true;
            return route.abort('failed');
        }
        return route.continue();
    });
    await page.getByLabel('Your message').fill(message);
    await page
        .getByRole('button', { name: 'Send message', exact: true })
        .click();
    await expect(
        page.getByRole('button', { name: 'Retry message', exact: true }),
    ).toBeVisible();
    await expect(page.getByLabel('Your message')).toHaveValue(message);
    await page
        .getByRole('button', { name: 'Retry message', exact: true })
        .click();
    await expect(
        page.locator('.care-message').filter({ hasText: message }),
    ).toHaveCount(1);
    await page.reload();
    await expect(
        page.locator('.care-message').filter({ hasText: message }),
    ).toHaveCount(1);
    const long =
        `Synthetic scrolling fixture ${Date.now()}: ` +
        'Fictional care coordination text for scroll verification. '.repeat(45);
    await page.getByLabel('Your message').fill(long);
    await page
        .getByRole('button', { name: 'Send message', exact: true })
        .click();
    await expect(
        page.locator('.care-message').getByText(long, { exact: true }),
    ).toBeVisible();
    const history = page.getByRole('log', { name: 'Message history' });
    await expect
        .poll(() =>
            history.evaluate(
                (el) => el.scrollHeight - el.scrollTop - el.clientHeight,
            ),
        )
        .toBeLessThan(70);
    await history.evaluate((el) => {
        el.scrollTop = 0;
        el.dispatchEvent(new Event('scroll'));
    });
    const context = await browser.newContext();
    const caregiver = await context.newPage();
    await login(caregiver, 'caregiver');
    await caregiver.goto(path);
    await expect(
        caregiver.getByText('Live updates connected', { exact: true }),
    ).toBeVisible();
    const reply = `Synthetic incoming reading-position check ${Date.now()}`;
    await caregiver.getByLabel('Your message').fill(reply);
    await caregiver
        .getByRole('button', { name: 'Send message', exact: true })
        .click();
    await expect(
        caregiver.locator('.care-message').getByText(reply, { exact: true }),
    ).toBeVisible();
    await page.bringToFront();
    await expect(page.getByText(reply, { exact: true })).toBeAttached();
    await expect(
        page.getByRole('button', {
            name: 'New messages — jump to latest',
            exact: true,
        }),
    ).toBeVisible();
    expect(await history.evaluate((el) => el.scrollTop)).toBeLessThan(20);
    await page
        .getByRole('button', {
            name: 'New messages — jump to latest',
            exact: true,
        })
        .click();
    await expect
        .poll(() =>
            history.evaluate(
                (el) => el.scrollHeight - el.scrollTop - el.clientHeight,
            ),
        )
        .toBeLessThan(70);
    await expect(page.getByText(reply, { exact: true })).toBeVisible();
    await context.close();
});
