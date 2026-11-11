# Vercel container preparation

Prepared on 2026-11-11 for the existing Laravel / Inertia application. Nothing has been uploaded or deployed. Use the container preset; this is a PHP HTTP application, not a static Vite deployment.

References checked: [Vercel's Laravel guide](https://vercel.com/kb/guide/laravel-php-with-docker), [Container Runtime](https://vercel.com/docs/functions/runtimes/container), and [FrankenPHP image documentation](https://frankenphp.dev/docs/docker/). The Vercel container runtime is currently in beta; confirm access and account limits before importing the repository.

## Files and build

- `Dockerfile.vercel`: Debian FrankenPHP with PHP 8.5, Composer 2 and a Node 22 build stage. Locked Symfony packages require PHP >=8.4.1; Vite+ requires Node >=22.18 on the Node 22 branch. Moving to PHP 8.3 would break this lockfile.
- `Caddyfile`: only `/app/public` is exposed, using `PORT` (default 80). Caddy serves static assets and Laravel's front controller in classic request mode. No Octane or application worker mode is introduced.
- `.dockerignore`: permits only required application/build source and denies everything else. It excludes all environment files, local dependencies/tools, private storage, logs, database copies, generated caches, development assets and credentials.
- `vercel.json`: explicitly selects `Dockerfile.vercel` and routes requests, including assets, to the application service.
- `deploy/vercel-entrypoint.sh`: creates disposable framework directories under `/tmp` and starts the supplied command as `www-data`. It never migrates, seeds, generates keys or starts background services.

The PHP extension installer supplies `pdo_mysql`, `mbstring`, `curl`, `dom`, `fileinfo`, `gd`, `intl`, `zip`, `sodium` and OPcache. GD is used when processing caregiver photographs. Core PHP supplies PDO, OpenSSL, session, ctype, filter, hash, iconv and tokenizer. Composer's platform check runs against the installed production packages during the image build. SQLite and test-only extensions are not required by the web image.

Composer installs from its lockfile without development packages. npm installs from its lockfile with build dependencies. The frontend is built in the PHP-equipped stage so Wayfinder can run `php artisan wayfinder:generate --with-form`. Composer package discovery runs after application source is copied. No `.env` is created or copied, and no database or application key is required for building. Node, npm, Composer and `node_modules` are absent from the final stage. Inertia SSR remains disabled.

Do not run `composer setup`, `artisan optimize`, or `config:cache` during this image build: setup performs migrations, and configuration caching would capture build-time settings. Local `bootstrap/cache` files are excluded. Runtime configuration comes from the container environment. Preserve one private `APP_KEY` per environment across releases, including when moving an existing encrypted database. Preview must have separate secrets and synthetic data.

## Runtime configuration

Enter real values through Vercel's environment settings, never source files or Docker build arguments. The image has safe defaults for production mode, MySQL, database sessions/cache/queues and stderr logging.

| Variables                                                                          | Required configuration                                                                                                                                                    |
| ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `APP_NAME`, `APP_URL`, `APP_KEY`                                                   | Name, actual HTTPS URL, stable secret encryption key                                                                                                                      |
| `APP_ENV`, `APP_DEBUG`                                                             | `production`, `false`                                                                                                                                                     |
| `DB_CONNECTION`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` | `mysql` and reachable external MySQL credentials; never the local/test database                                                                                           |
| `DB_URL`                                                                           | Leave unset unless intentionally using a compatible connection URL; it can override individual DB settings                                                                |
| `MYSQL_ATTR_SSL_CA`                                                                | Path to the provider's CA certificate when required; provision it through the runtime/release environment and verify TLS; do not copy private TLS material into the image |
| `SESSION_DRIVER`, `SESSION_ENCRYPT`, `SESSION_SECURE_COOKIE`                       | `database`, `true`, `true`; `sessions` table must exist                                                                                                                   |
| `SESSION_DOMAIN`, `SESSION_SAME_SITE`                                              | Usually unset domain and `lax`; verify cookies on the real hostname                                                                                                       |
| `CACHE_STORE`, `QUEUE_CONNECTION`                                                  | `database`, `database`; required cache/job tables must exist                                                                                                              |
| `MAIL_*`                                                                           | Authenticated mail service and approved sender for verification/recovery                                                                                                  |
| `BROADCAST_CONNECTION`, `REVERB_APP_ID`, `REVERB_APP_KEY`, `REVERB_APP_SECRET`     | `reverb` and matching credentials shared with the dedicated Reverb service                                                                                                |
| `REVERB_HOST`, `REVERB_PORT`, `REVERB_SCHEME`                                      | Reachable Reverb hostname, usually `443`, `https`                                                                                                                         |
| `REVERB_ALLOWED_ORIGINS`                                                           | Exact browser hostname allowlist on the Reverb service                                                                                                                    |
| `CARE_RETENTION_*`                                                                 | Keep disabled until the operator approves the retention policy                                                                                                            |

Do not configure file sessions, array sessions, or an instance-local rate-limit cache in production. Do not set `DEMO_PASSWORD` or run demonstration seeders. Database credentials must support the application's MySQL transaction/row-lock behavior and aggregate connection demand across instances. Database and private object-store backups, plus a separately protected copy of the encryption key, remain operator responsibilities.

FrankenPHP receives HTTP behind Vercel's HTTPS edge. Before production, configure Laravel's trusted proxy settings for the actual proxy infrastructure, then verify HTTPS redirects, signed verification links, secure cookies and client-address rate limits. This preparation does not blindly trust all forwarded headers or change the existing authentication middleware. `APP_URL` alone is not proof that request scheme detection works through the edge.

## Public frontend build configuration

The Dockerfile accepts only these public arguments: `VITE_APP_NAME`, `VITE_REVERB_APP_KEY`, `VITE_REVERB_HOST`, `VITE_REVERB_PORT` and `VITE_REVERB_SCHEME`. They are compiled into browser assets; none may contain private credentials. The Reverb application key is public; its secret is server-only.

Supply the matching public values to the container build pipeline. Setting runtime `REVERB_*` variables cannot change previously compiled JavaScript. Local Docker accepts `--build-arg`; this environment could not verify Vercel's forwarding of project variables into Docker build arguments. Confirm that behavior in a non-production build before enabling live updates. If arguments are not supplied, the image still builds, but the browser does not establish Reverb connections. Do not treat that as realtime verification.

## Services and unresolved production requirements

1. **External MySQL:** stores accounts, encrypted care information, sessions, cache, jobs, messages and notifications. Provision TLS, restricted credentials, backups and connection capacity near the deployment region. Run reviewed migrations once through a separate release runner after backing up existing data. Startup must not run migrations.
2. **Private object storage and adapter integration:** current controllers and the purge job explicitly use `Storage::disk('local')`. `FILESYSTEM_DISK=s3` alone will not redirect them. The S3 Flysystem adapter is also not installed. Before allowing real uploads on Vercel, implement and test a private object-store adapter for that disk or consistently route the existing operations to an external private disk. Preserve authorized streaming/downloads and deletion jobs, migrate existing files separately, and test access across fresh instances. A public bucket or `storage:link` is inappropriate for credentials. This integration is deliberately outstanding; the container's `/tmp` is not durable upload storage.
3. **Queue worker:** run the existing `php artisan queue:work --tries=3 --backoff=5 --timeout=60` on a separately supervised worker service using the same release, key, MySQL and private storage configuration. This preserves current jobs without changing queue providers. The HTTP container does not run a worker. Vercel Daemons or an external worker host require their own provisioning and validation.
4. **Scheduler:** a separately supervised scheduler must run existing scheduled tasks, with singleton execution where needed. No authenticated HTTP scheduler endpoint is implemented here, so adding a Vercel Cron expression alone would not run Artisan tasks.
5. **Reverb WSS service:** run Reverb separately with TLS and origin restrictions. This image starts FrankenPHP only; it does not expose a Reverb listener. Vercel now documents WebSockets on Functions, but that does not configure Reverb clustering, pub/sub, reconnection or its routing for this project. A dedicated Reverb host preserves the current client integration; multiple Reverb instances also require shared pub/sub configuration.
6. **Email, HTTPS and operational controls:** configure mail delivery, real domain, proxy handling, monitoring, storage permissions, privacy/operator information and recovery procedures, then exercise full staging workflows with synthetic data.

The application source can be prepared for GitHub while these production services are pending. It must not be described as a fully verified Vercel deployment yet.

## Local verification when Docker is available

Run these from the project root; they only build and test locally:

```powershell
docker build --pull --progress=plain --file Dockerfile.vercel --tag eldercare-vercel:local .
docker run --rm --entrypoint frankenphp eldercare-vercel:local validate --config /etc/frankenphp/Caddyfile --adapter caddyfile
```

For a build with realtime settings, add the public `--build-arg VITE_REVERB_*` options described above. Never pass server secrets as build arguments. Test runtime settings using a private, ignored Docker-format environment file, with a separate staging database already migrated:

```powershell
docker run --rm --name eldercare-vercel-local --publish 8080:8080 --env PORT=8080 --env SESSION_SECURE_COOKIE=false --env-file .env.vercel.local eldercare-vercel:local
```

Use `SESSION_SECURE_COOKIE=false` only for that local HTTP check. Configure the local environment file's `APP_URL` to `http://localhost:8080`. Docker environment files do not interpolate `${OTHER_VARIABLE}` like Laravel dotenv files; provide literal values. Docker's `127.0.0.1` is the container itself; for a Windows-hosted staging MySQL service use `host.docker.internal` with appropriately restricted database access.

Check `/up`, the landing page and login; inspect asset responses and confirm no reference to the Vite development server. Verify database sessions across two containers, role restrictions, mail links, authorized uploads across recycled instances, queues, scheduling conflicts and private messaging. `/up` proves framework boot only, not all external services. Keep the production database out of these checks.

Before any later GitHub upload, inspect the files being committed. `.gitignore` now excludes private runtime storage, cache contents, database copies and local secret directories as well as environment files. Upload source and both lockfiles; exclude dependencies, private data and test artifacts. Do not bypass the ignore rules with a whole-folder ZIP upload.

## Verification record

Results from this preparation on 2026-11-11:

| Check                                   | Actual result                                                                                    |
| --------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Requested deployment files              | All three exist and are nonempty                                                                 |
| Service manifest                        | JSON parses; selects `Dockerfile.vercel` with the container runtime                              |
| `composer validate --strict`            | Passed                                                                                           |
| `composer check-platform-reqs --no-dev` | Passed on local PHP 8.5.12; image also runs this check during its build                          |
| `npm run build`                         | Passed; Wayfinder generated routes and 2,780 modules built                                       |
| `npm run types:check`                   | Passed                                                                                           |
| `npm run check`                         | Passed after formatting the two new files; formatter, lint and ESLint checks clean               |
| MySQL regression suite                  | 84 passed, 544 assertions; dedicated `elder_care_direct_test` only                               |
| Entrypoint syntax                       | `bash -n` passed                                                                                 |
| Entrypoint execution under Git Bash     | Blocked by Windows sandbox filesystem permissions; Linux execution remains unverified            |
| Git exclusions                          | All existing upload/framework/cache files excluded; both lockfiles and deployment files included |
| Docker build / Caddy runtime            | Not run: Docker/Podman/FrankenPHP CLIs are not installed or available on this machine            |
| Vercel deployment / external services   | Not run or provisioned; no publishing was authorized                                             |

These checks establish source preparation and local regressions. They do not establish a successful Linux image build or a working Vercel production environment. Container startup, environment forwarding, edge proxy behavior, external private storage and cross-instance workflows must still be verified on staging.
