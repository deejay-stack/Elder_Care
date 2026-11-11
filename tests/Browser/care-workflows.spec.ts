import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

const environment = readFileSync('.env', 'utf8');
const demoPassword =
    process.env.E2E_DEMO_PASSWORD ??
    environment.match(/^DEMO_PASSWORD=(.+)$/m)?.[1].trim();
const password = 'E2e-Synthetic-Only!47';
const stamp = Date.now();
const familyEmail = `e2e-family-${stamp}@example.test`;
const caregiverEmail = `e2e-caregiver-${stamp}@example.test`;
const caregiverName = `Synthetic Caregiver ${stamp}`;
let elderlyPath = '';
let caregiverId = '';
let credentialPath = '';

async function login(page: Page, email: string, secret = password) {
    await page.goto('/login');
    await page.getByLabel('Email address').fill(email);
    await page.getByLabel('Password', { exact: true }).fill(secret);
    await page.getByRole('button', { name: 'Log in', exact: true }).click();
    await expect(page).toHaveURL(/\/(dashboard|admin)$/);
    await expect(page.locator('h1').first()).toBeVisible();
}

async function registerAndVerify(
    page: Page,
    role: string,
    email: string,
    name: string,
) {
    await page.goto('/register');
    await page.getByLabel('I am joining as').selectOption(role);
    await page.getByLabel('Name', { exact: true }).fill(name);
    await page.getByLabel('Email address').fill(email);
    await page.getByLabel('Password', { exact: true }).fill(password);
    await page.getByLabel('Confirm password').fill(password);
    await page.locator('[name="privacy_accepted"]').check();
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page).toHaveURL(/\/email\/verify$/);
    let verification = '';
    await expect
        .poll(
            () => {
                const log = readFileSync('storage/logs/laravel.log', 'utf8')
                    .replace(/=\r?\n/g, '')
                    .replace(/=3D/g, '=');
                const position = log.lastIndexOf(`To: ${email}`);
                verification =
                    position < 0
                        ? ''
                        : (
                              log
                                  .slice(position)
                                  .match(
                                      /http:\/\/localhost:8000\/email\/verify\/[^\s<>"\]]+/,
                                  )?.[0] ?? ''
                          ).replace(/&amp;/g, '&');
                return Boolean(verification);
            },
            {
                timeout: 20_000,
                message: 'Queued verification mail reaches the local mail log',
            },
        )
        .toBe(true);
    await page.goto(verification);
    await expect(page).toHaveURL(/\/dashboard(?:\?.*)?$/);
}

async function accessible(page: Page) {
    const result = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze();
    expect(result.violations).toEqual([]);
    expect(
        await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
        ),
    ).toBe(true);
}

async function act(page: Page, action: string, button: string, reason = '') {
    await page.getByLabel('Choose an action').selectOption(action);
    if (reason)
        await page.getByLabel('Reason or coordination note').fill(reason);
    if (['cancel', 'decline', 'complete'].includes(action)) {
        await page.getByRole('button', { name: button, exact: true }).click();
        await expect(page.getByRole('dialog')).toBeVisible();
    }
    await Promise.all([
        page.waitForResponse(
            (response) =>
                response.request().method() === 'PATCH' &&
                response.url().includes('/requests/'),
        ),
        (['cancel', 'decline', 'complete'].includes(action)
            ? page.getByRole('dialog')
            : page
        )
            .getByRole('button', { name: button, exact: true })
            .click(),
    ]);
    await expect(
        page.getByText('Request and appointment records updated.', {
            exact: true,
        }),
    ).toBeVisible();
    await expect(page.locator('.care-errors')).toHaveCount(0);
}

test.describe.serial('complete care coordination', () => {
    test.skip(
        !demoPassword,
        'Seed local synthetic accounts and configure E2E_DEMO_PASSWORD or DEMO_PASSWORD.',
    );
    test('family registration, queued email verification and elderly record persistence', async ({
        page,
    }) => {
        await registerAndVerify(
            page,
            'family',
            familyEmail,
            `Synthetic Family ${stamp}`,
        );
        await page.goto('/elderly/create');
        await page
            .getByLabel('Full name', { exact: true })
            .fill(`Synthetic Elderly Client ${stamp}`);
        await page.getByLabel('Date of birth').fill('1950-01-01');
        await page
            .getByLabel('Address for the care arrangement')
            .fill('Fictional test address in Bohol');
        await page
            .getByLabel('Emergency contact name and phone number')
            .fill('Synthetic contact, +63 900 000 0000');
        await page.locator('fieldset input[type="checkbox"]').first().check();
        await page
            .getByLabel('Relevant care instructions (optional)')
            .fill('Synthetic preference: support agreed daily routines.');
        await page.getByLabel(/I am authorized to share/).check();
        await page
            .getByRole('button', { name: 'Save elderly profile' })
            .click();
        await expect(page).toHaveURL(/\/elderly\/\d+$/);
        elderlyPath = new URL(page.url()).pathname;
        await page.reload();
        await expect(
            page.getByText('Fictional test address in Bohol', { exact: true }),
        ).toBeVisible();
        await accessible(page);
    });

    test('caregiver onboarding, private credential upload, availability and administrative approval', async ({
        page,
        browser,
    }) => {
        test.setTimeout(90_000);
        await registerAndVerify(
            page,
            'caregiver',
            caregiverEmail,
            caregiverName,
        );
        await page.goto('/caregiver/profile');
        await page
            .getByLabel('Professional introduction')
            .fill(
                'Synthetic nonmedical caregiver profile created solely for browser verification.',
            );
        await page.getByLabel('Service area in Bohol').fill('Buenavista');
        await page.getByLabel('Years of relevant experience').fill('4');
        await page
            .getByRole('group', { name: 'Relevant skills' })
            .locator('input')
            .first()
            .check();
        await page
            .getByRole('group', { name: 'Assistance offered' })
            .locator('input')
            .first()
            .check();
        await page
            .getByRole('button', { name: 'Save professional profile' })
            .click();
        await expect(
            page.getByText('Profile saved for administrative review.', {
                exact: true,
            }),
        ).toBeVisible();
        await page
            .getByLabel('Qualification or certification title', { exact: true })
            .fill('Synthetic browser training');
        await page
            .getByLabel('Issuing organization', { exact: true })
            .fill('Fictional test issuer');
        await page.getByLabel('Supporting credential document').setInputFiles({
            name: 'synthetic.png',
            mimeType: 'image/png',
            buffer: Buffer.from(
                'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a3e8AAAAASUVORK5CYII=',
                'base64',
            ),
        });
        await page
            .getByRole('button', { name: 'Submit credential for review' })
            .click();
        const download = page.getByRole('link', {
            name: 'Download submitted document',
        });
        await expect(download).toBeVisible();
        credentialPath = (await download.getAttribute('href')) ?? '';
        await page.goto('/caregiver/availability');
        for (const day of [
            'Sunday',
            'Monday',
            'Tuesday',
            'Wednesday',
            'Thursday',
            'Friday',
            'Saturday',
        ]) {
            await page.getByLabel(day, { exact: true }).check();
            await page.getByLabel(`${day} start time`).fill('00:00');
            await page.getByLabel(`${day} end time`).fill('23:59');
        }
        await page.getByRole('button', { name: 'Save availability' }).click();
        await expect(
            page.getByText('Availability saved in Philippine time.', {
                exact: true,
            }),
        ).toBeVisible();
        await expect(page.locator('.care-errors')).toHaveCount(0);
        const adminContext = await browser.newContext();
        const admin = await adminContext.newPage();
        await login(admin, 'admin@eldercare.example.test', demoPassword);
        await admin.goto('/admin/caregivers');
        await admin
            .getByRole('row')
            .filter({ hasText: caregiverName })
            .getByRole('link', { name: 'Review application' })
            .click();
        await expect(admin).toHaveURL(/\/admin\/caregivers\/\d+$/);
        caregiverId = new URL(admin.url()).pathname.split('/').pop()!;
        expect((await admin.request.get(credentialPath)).status()).toBe(200);
        await admin
            .getByLabel('Review notes and reason')
            .fill(
                'Synthetic document reviewed for automated testing only; no real professional is represented.',
            );
        await admin.getByLabel(/I have reviewed the supplied/).check();
        await admin
            .getByRole('button', { name: 'Save review decision' })
            .click();
        await expect(
            admin.getByText('Review decision saved.', { exact: true }),
        ).toBeVisible();
        await expect(admin.locator('.care-errors')).toHaveCount(0);
        await page.goto(`/caregivers/${caregiverId}`);
        await expect(
            page.getByRole('heading', { name: caregiverName, exact: true }),
        ).toBeVisible();
        await expect(
            page.getByText('Synthetic browser training', { exact: false }),
        ).toBeVisible();
        await accessible(page);
        await adminContext.close();
    });

    test('booking acceptance, real WebSocket chat, care monitoring and completion', async ({
        page,
        browser,
    }) => {
        test.setTimeout(300_000);
        await login(page, familyEmail);
        await page.goto(`/requests/create?caregiver=${caregiverId}`);
        await page
            .getByLabel('Elderly family member')
            .selectOption({ label: `Synthetic Elderly Client ${stamp}` });
        await page.getByLabel('Type of assistance').selectOption({ index: 1 });
        await page
            .getByLabel('Care requirements and practical details')
            .fill('Synthetic browser request for agreed daily support.');
        let start = new Date(
            Math.ceil((Date.now() + 60_000) / 60_000) * 60_000,
        );
        const local = (date: Date) =>
            new Date(date.getTime() + 8 * 3600_000).toISOString().slice(0, 16);
        if (local(start).slice(11) === '23:59')
            start = new Date(start.getTime() + 60_000);
        const end = new Date(
            Math.min(
                start.getTime() + 600_000,
                new Date(
                    local(start).slice(0, 10) + 'T23:59:00+08:00',
                ).getTime(),
            ),
        );
        await page
            .getByLabel('Preferred start (Philippine time)')
            .fill(local(start));
        await page
            .getByLabel('Preferred end (Philippine time)')
            .fill(local(end));
        await page.getByRole('button', { name: 'Submit care request' }).click();
        await expect(page).toHaveURL(/\/requests\/\d+$/);
        const requestPath = new URL(page.url()).pathname;
        const caregiverContext = await browser.newContext();
        const caregiver = await caregiverContext.newPage();
        await login(caregiver, caregiverEmail);
        await caregiver.goto(requestPath);
        await act(caregiver, 'accept', 'Accept request');
        await page.reload();
        const appointmentPath = await page
            .getByRole('link', { name: 'Appointment & care activities' })
            .getAttribute('href');
        const conversationPath = await page
            .getByRole('link', { name: 'Open private conversation' })
            .getAttribute('href');
        let frames = 0;
        caregiver.on('websocket', (socket) =>
            socket.on('framereceived', (event) => {
                if (String(event.payload).includes('care.updated')) frames++;
            }),
        );
        await caregiver.goto(conversationPath!);
        await page.goto(conversationPath!);
        await expect(
            caregiver.getByText('Live updates connected', { exact: true }),
        ).toBeVisible({ timeout: 20_000 });
        await expect(
            page.getByText('Live updates connected', { exact: true }),
        ).toBeVisible({ timeout: 20_000 });
        const message = `Synthetic persistent message ${stamp}`;
        await page.getByLabel('Your message').fill(message);
        await page
            .getByRole('button', { name: 'Send message', exact: true })
            .click();
        await expect(caregiver.getByText(message, { exact: true })).toBeVisible(
            { timeout: 10_000 },
        );
        expect(frames).toBeGreaterThan(0);
        await caregiver
            .getByLabel('Your message')
            .fill(`Synthetic reply ${stamp}`);
        await caregiver
            .getByRole('button', { name: 'Send message', exact: true })
            .click();
        await expect(
            page.getByText(`Synthetic reply ${stamp}`, { exact: true }),
        ).toBeVisible({ timeout: 10_000 });
        await page.reload();
        await expect(page.getByText(message, { exact: true })).toBeVisible();
        await caregiver.goto(requestPath);
        // The clock advances naturally; production scheduling rules are exercised unchanged.
        await expect
            .poll(
                async () => {
                    await caregiver.reload();
                    return caregiver
                        .getByRole('option', {
                            name: 'Start appointment',
                            exact: true,
                        })
                        .count();
                },
                { timeout: 190_000, intervals: [5000] },
            )
            .toBe(1);
        await act(caregiver, 'start', 'Start appointment');
        await caregiver.goto(appointmentPath!);
        await caregiver
            .getByLabel('Related task (optional)')
            .selectOption({ index: 1 });
        await caregiver.getByLabel('Task status').selectOption('completed');
        const note = `Synthetic factual care activity ${stamp}`;
        await caregiver.getByLabel('Factual activity note').fill(note);
        await caregiver
            .getByRole('button', { name: 'Save care activity', exact: true })
            .click();
        await expect(caregiver.getByText(note, { exact: true })).toBeVisible();
        await page.goto(appointmentPath!);
        await expect(page.getByText(note, { exact: true })).toBeVisible();
        await accessible(page);
        await caregiver.goto(requestPath);
        await act(caregiver, 'complete', 'Complete appointment');
        await page.goto('/appointments?status=completed');
        await expect(
            page
                .getByText(`Synthetic Elderly Client ${stamp}`, {
                    exact: false,
                })
                .first(),
        ).toBeVisible();
        expect((await caregiver.request.get(elderlyPath)).status()).toBe(403);
        await caregiverContext.close();
    });

    test('rescheduling requires other-party approval and cancellation removes upcoming care', async ({
        page,
        browser,
    }) => {
        await login(page, familyEmail);
        await page.goto(`/requests/create?caregiver=${caregiverId}`);
        await page
            .getByLabel('Elderly family member')
            .selectOption({ index: 1 });
        await page.getByLabel('Type of assistance').selectOption({ index: 1 });
        await page
            .getByLabel('Care requirements and practical details')
            .fill('Synthetic rescheduling and cancellation workflow.');
        const future = (hour: number) =>
            new Date(Date.now() + 3 * 86400_000 + 8 * 3600_000)
                .toISOString()
                .slice(0, 10) + `T${hour}:00`;
        await page
            .getByLabel('Preferred start (Philippine time)')
            .fill(future(10));
        await page
            .getByLabel('Preferred end (Philippine time)')
            .fill(future(11));
        await page.getByRole('button', { name: 'Submit care request' }).click();
        await expect(page).toHaveURL(/\/requests\/\d+$/);
        const requestPath = new URL(page.url()).pathname;
        const context = await browser.newContext();
        const caregiver = await context.newPage();
        await login(caregiver, caregiverEmail);
        await caregiver.goto(requestPath);
        await act(caregiver, 'accept', 'Accept request');
        await page.reload();
        await page.getByLabel('Choose an action').selectOption('reschedule');
        await page
            .getByLabel('Proposed start (Philippine time)')
            .fill(future(12));
        await page
            .getByLabel('Proposed end (Philippine time)')
            .fill(future(13));
        await page
            .getByLabel('Reason or coordination note')
            .fill('Synthetic change requested by the family.');
        await page
            .getByRole('button', { name: 'Request a new time', exact: true })
            .click();
        await expect(
            page.getByText('A new time is awaiting review.', { exact: true }),
        ).toBeVisible();
        await caregiver.reload();
        await act(caregiver, 'approve_reschedule', 'Approve proposed time');
        await page.reload();
        await act(
            page,
            'cancel',
            'Cancel request',
            'Synthetic care request no longer required.',
        );
        await expect(page.locator('.care-badge').first()).toHaveText(
            'cancelled',
        );
        await context.close();
    });

    test('unrelated family, administrator and missing CSRF cannot access private operations', async ({
        page,
    }) => {
        await login(page, 'other-family@eldercare.example.test', demoPassword);
        expect((await page.request.get(elderlyPath)).status()).toBe(403);
        expect((await page.request.get(credentialPath)).status()).toBe(403);
        expect((await page.request.get('/admin')).status()).toBe(403);
        expect(
            (
                await page.request.post('/notifications/read', {
                    headers: { Accept: 'application/json' },
                })
            ).status(),
        ).toBe(419);
    });
});

test('all role navigation destinations render, remain accessible and fit supported viewports', async ({
    browser,
}) => {
    test.skip(!demoPassword, 'Local demo credentials required.');
    test.setTimeout(180_000);
    for (const [email, paths] of [
        [
            'family@eldercare.example.test',
            [
                '/dashboard',
                '/caregivers',
                '/elderly',
                '/requests',
                '/appointments',
                '/activities',
                '/messages',
                '/notifications',
                '/settings/profile',
            ],
        ],
        [
            'caregiver@eldercare.example.test',
            [
                '/dashboard',
                '/caregiver/profile',
                '/caregiver/availability',
                '/requests',
                '/appointments',
                '/elderly',
                '/activities',
                '/messages',
                '/notifications',
                '/settings/security',
            ],
        ],
        [
            'admin@eldercare.example.test',
            [
                '/admin',
                '/admin/users',
                '/admin/caregivers',
                '/elderly',
                '/requests',
                '/appointments',
                '/activities',
                '/admin/communications',
                '/notifications',
                '/admin/reports',
                '/admin/audit',
                '/admin/settings',
            ],
        ],
    ] as const) {
        const context = await browser.newContext();
        const page = await context.newPage();
        const errors: string[] = [];
        page.on('pageerror', (e) => errors.push(e.message));
        await login(page, email, demoPassword);
        for (const path of paths) {
            const response =
                new URL(page.url()).pathname === path
                    ? await page.reload()
                    : await page.goto(path);
            expect(response?.status(), path).toBe(200);
            if (new URL(page.url()).pathname === '/user/confirm-password') {
                await page
                    .getByLabel('Password', { exact: true })
                    .fill(demoPassword!);
                await page
                    .getByRole('button', {
                        name: 'Confirm password',
                        exact: true,
                    })
                    .click();
            }
            await expect(page).toHaveURL(
                new RegExp(`${path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`),
            );
            await expect(page.locator('h1').first()).toBeVisible();
            for (const width of [375, 768, 1024, 1440]) {
                await page.setViewportSize({ width, height: 900 });
                expect(
                    await page.evaluate(
                        () =>
                            document.documentElement.scrollWidth <= innerWidth,
                    ),
                    `${email}: ${path} at ${width}px`,
                ).toBe(true);
                if (path === '/dashboard' || path === '/admin')
                    await page.screenshot({
                        path: `.tools/${email.split('@')[0]}-${width}.png`,
                        fullPage: true,
                    });
            }
            await accessible(page);
        }
        for (const width of [375, 768, 1024, 1440]) {
            await page.setViewportSize({ width, height: 900 });
            await page.goto('/appointments?view=calendar');
            await accessible(page);
            if (width < 950) {
                const toggle = page.getByRole('button', {
                    name: 'Open navigation',
                });
                await toggle.click();
                await expect(
                    page.getByRole('navigation', {
                        name: 'Workspace navigation',
                    }),
                ).toBeVisible();
                await page.keyboard.press('Escape');
                await expect(toggle).toBeFocused();
            }
        }
        expect(errors).toEqual([]);
        await context.close();
    }
});
