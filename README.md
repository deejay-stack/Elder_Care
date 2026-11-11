# Elder Care Direct

A Laravel 13 / React 19 / Inertia / TypeScript application for nonmedical elderly-care coordination in Bohol, Philippines. MySQL stores accounts, caregiver credentials and availability, authorized elderly records, care requests, appointments, factual care activities, private conversations, notifications and audit history. Reverb and Echo deliver authorized live updates, with database persistence and automatic refresh as a fallback.

The application is implemented locally. Production release still requires the operator's domain, HTTPS, mail transport, identity/contact information, approved privacy/retention policy and infrastructure checks described in [deployment](docs/deployment.md) and [limitations](docs/limitations.md). Fictional development profiles are explicitly labelled.

[Vercel container preparation](docs/vercel.md) covers the FrankenPHP Docker build, runtime settings and outstanding production dependencies. No application has been uploaded or deployed by this preparation.

## Local preview and accounts

Open **http://localhost:8000** with MySQL, Laravel, Vite, Reverb and a queue worker running. This workspace has already been configured and migrated.

Synthetic login accounts:

| Role                                   | Email                                  |
| -------------------------------------- | -------------------------------------- |
| Family                                 | family@eldercare.example.test          |
| Caregiver                              | caregiver@eldercare.example.test       |
| Administrator                          | admin@eldercare.example.test           |
| Unrelated family for permission checks | other-family@eldercare.example.test    |
| Second caregiver                       | other-caregiver@eldercare.example.test |

Their generated password is the private `DEMO_PASSWORD` value in the ignored `.env`. Do not commit or reuse it for real accounts. The demonstration seeder is restricted to local/testing environments. Registration and recovery email use the private local log at `storage/logs/laravel.log`; no external email is sent by the current configuration.

## Verified stack

| Component                     | Version verified here                     |
| ----------------------------- | ----------------------------------------- |
| PHP                           | 8.5.12 NTS x64, portable in `.tools/php`  |
| Composer / Laravel Installer  | 2.11.1 / 5.32.0                           |
| Laravel / Fortify / Reverb    | 13.40.0 / 1.41.0 / 1.12.0                 |
| React / Inertia React         | 19.3.1 / 3.11.0                           |
| TypeScript / Tailwind / Vite+ | 5.9.3 / 4.3.5 / 1.4.0                     |
| Node / npm                    | 22.21.0 / 10.9.4                          |
| MySQL                         | 8.0.43, existing MySQL80 Windows service  |
| Git                           | 2.49.0.windows.1                          |
| Playwright / axe-core         | 1.65.0 / 4.14.0, installed Microsoft Edge |
| Lucide / Motion               | 0.475.0 / 14.11.1                         |

Use **PHP 8.4.1 or newer for this lockfile**; Symfony dependencies raise the minimum above Laravel's general PHP 8.3 requirement. PHP needs curl, ctype, DOM/XML, fileinfo, filter, GD, hash, intl, mbstring, OpenSSL, PCRE, PDO with pdo_mysql, session, sodium, tokenizer and zip. SQLite is used only for optional isolated tests. Windows PHP also needs the Microsoft Visual C++ runtime. Portable PHP and Composer were downloaded from official sources and SHA256 verified; system PATH was not changed.

## Setup

The official React starter kit was initialized directly in this workspace, from `laravel/react-starter-kit` commit `360a762f27bee98798557de16e1c1e78eed61116`. There is one application, with Laravel conventions and reusable React components.

In this prepared Windows workspace, activate portable tools in each PowerShell terminal:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
. .\scripts\Use-LocalTools.ps1
```

The policy change applies only to that terminal. Alternatively call `.\.tools\php\php.exe` and `.\.tools\composer.cmd` directly. Use `npm.cmd` where PowerShell blocks `npm.ps1`.

On a fresh checkout, install the required tools normally, then:

```powershell
composer install
npm.cmd ci
Copy-Item .env.example .env
php artisan key:generate
```

Do not overwrite an existing `.env` or regenerate an established application key. Create MySQL schemas `elder_care_direct` and `elder_care_direct_test` and a dedicated user granted access only to them. Populate `DB_*` privately. The operator provisioned this workspace through MySQL's password prompt; no root password was shared. The application database and destructive test database are separate.

Set unique Reverb application ID/key/secret in `.env` (the key is public client configuration; the secret stays server-side). The prepared workspace already has generated values. `php artisan reverb:install` can assist a fresh installation. Keep `REVERB_ALLOWED_ORIGINS` restricted to your actual browser hostnames.

```powershell
php artisan migrate
php artisan db:seed
npm.cmd run build
```

`DatabaseSeeder` installs only reference services and skills. To install fictional local users, privately set a strong `DEMO_PASSWORD`, then run `php artisan db:seed --class=DemoSeeder`. Provision a real administrator only through `php artisan care:admin`, which prompts privately for the password. Production administrators must configure and confirm two-factor authentication before using operational pages.

## Run development services

Keep the existing MySQL80 service running. In separate terminals with PHP activated:

```powershell
php artisan serve --host=127.0.0.1 --port=8000
```

```powershell
npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

```powershell
php artisan reverb:start --host=127.0.0.1 --port=8080
```

```powershell
php artisan queue:work --tries=5 --backoff=5 --timeout=60 --sleep=1
```

Start Reverb before generating broadcast work. Monitor `php artisan queue:failed`; retry a failed job only after resolving its cause. Stop foreground services with Ctrl+C. A combined `composer dev` command is also available. These development servers are not a production hosting configuration.

## Main workflows

The [complete visual redesign report](docs/visual-redesign.md) documents the new typography, text-only public navigation, collapsible role sidebar, landing page, dashboard layouts, assets and verification.

The [UI enhancement report](docs/ui-enhancements.md) covers icon navigation, accessible mobile drawers, reduced-motion transitions, loading states, available-slot selection and message retry/scroll behavior.

Families register and verify email, add elderly profiles, search approved caregivers by service, skill, qualifications, experience, area and availability, request care and manage appointments. Owners can grant another verified family account view/edit access or revoke it. Caregivers complete professional profiles, privately submit credentials, configure hours/time off and respond to requests. Administrators review applications and manage accounts, service catalogs, assignments, reports and audits.

Acceptance creates an appointment and agreed care tasks. Both participants can propose a reschedule; the other party must approve it. Existing time remains reserved until approval. Assigned caregivers start care during the agreed interval, record factual task updates and complete the service. Private chat and notifications connect these operations. Administrators can inspect communication metadata; they cannot read participants' message histories.

All appointment entry/display uses Asia/Manila; instants are stored as UTC. Transactions lock stable caregiver and elderly rows to prevent conflicting reservations, including concurrent acceptance. Duplicate request/message tokens prevent accidental repeated submissions.

## Checks

For MySQL tests, copy `.env` to `.env.testing` privately once, then set `APP_ENV=testing`, `DB_DATABASE=elder_care_direct_test`, `BROADCAST_CONNECTION=null`, `QUEUE_CONNECTION=sync`, `MAIL_MAILER=array`, `CACHE_STORE=array`, `SESSION_DRIVER=array`. The PHPUnit configuration forces the test database, and the test bootstrap rejects any other MySQL database.

```powershell
php vendor/bin/phpunit --configuration=phpunit.mysql.xml
php vendor/bin/pint --test
npm.cmd run check
npm.cmd run types:check
npm.cmd run build
composer validate --strict
composer check-platform-reqs
composer audit
npm.cmd audit
```

With local services running, synthetic fixtures seeded, `.env` readable and `MAIL_MAILER=log`, run `npm.cmd run test:e2e`. Browser tests use Edge, create only fictional records, read verification links privately from the local mail log and exercise actual WebSocket delivery. They require a disposable development database, never a production instance. `E2E_DEMO_PASSWORD` may override the local fixture password. The optional `phpunit.xml` uses isolated in-memory SQLite and skips the MySQL concurrency test.

See [executed results](docs/testing.md), [requirements traceability](docs/requirements.md), [architecture and ERD](docs/architecture.md), [privacy impact assessment](docs/privacy-impact.md) and [production deployment/recovery](docs/deployment.md).

## Troubleshooting

- PHP/Composer missing: activate local tools or install supported versions; inspect `php --ini` and `php -m` for extension problems.
- MySQL access denied: check the existing service and private dedicated credentials, then `php artisan config:clear`. Do not reset the operator's root password.
- Missing Vite manifest: run the build or keep Vite running. A stale `public/hot` after Vite stops should be removed so Laravel serves built assets.
- Live updates disconnected: check Reverb, origin/host configuration and the queue worker. Saved messages remain available and protected pages refresh automatically. Refresh an open session after changing local Reverb credentials.
- Verification/reset mail absent: check the worker and failed jobs. Log mail is local testing only; treat links and logs as secrets.
- Upload rejected unexpectedly: PHP must permit a 5 MB credential and a larger request body; the local PHP configuration permits 5 MB uploads and 8 MB requests. Application validation still applies.
- TLS errors: correct the CA bundle or certificate; do not disable verification.

Official references: [Laravel installation](https://laravel.com/docs/13.x/installation), [starter kits](https://laravel.com/docs/13.x/starter-kits), [deployment](https://laravel.com/framework/docs/13.x/deployment), [Reverb](https://laravel.com/docs/13.x/reverb), [PHP](https://www.php.net/downloads.php?os=windows), [Composer](https://getcomposer.org/download/), [Node releases](https://nodejs.org/en/about/previous-releases).
