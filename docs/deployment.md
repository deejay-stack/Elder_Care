# Deployment, backup and recovery

For a conventional host, target a PHP-compatible host or VM running Nginx, PHP-FPM, MySQL, a persistent queue worker, Reverb and a scheduler. For Vercel's container runtime, use the separate [Vercel preparation guide](vercel.md), including its external-storage and worker requirements. Static-only hosting cannot run this application. No public production server/domain has been provisioned or deployed.

## Host and release configuration

Use PHP 8.4.1+ for the current lockfile (8.5.12 verified), Composer 2, Node 22.18+ for building assets and MySQL 8. Install the extensions listed in README. Production does not need Vite's development server. Inertia server-side rendering is disabled by default (`INERTIA_SSR_ENABLED=false`); the tested frontend runs from compiled client assets without a separate Node rendering process. Set PHP `upload_max_filesize=5M`, `post_max_size=8M`, and a matching web-server body limit. Use separate Unix service users, restricted filesystem permissions, encrypted disks for database/private attachments, and TLS to remote MySQL if used. Bind MySQL and Reverb privately; expose HTTPS/WSS only.

Deploy code into a versioned release directory, link a persistent private `.env` and `storage`, and set the web root to `public/`. The service user needs write access to `storage` and `bootstrap/cache`; it should not own writable application source. Keep `storage/app/private` inaccessible through Nginx. Do not publish a storage symlink for credentials.

Create a dedicated production database/user. Keep migration privileges within that schema, and isolate tests in a separate environment. Store secrets through the deployment platform or a restricted `.env`, never Git or a frontend variable. Back up the established APP_KEY separately and securely. Loss of that key makes encrypted care information unrecoverable.

Required environment decisions:

| Setting                                   | Production value/purpose                                                                 |
| ----------------------------------------- | ---------------------------------------------------------------------------------------- |
| APP_ENV / APP_DEBUG                       | production / false                                                                       |
| APP_URL                                   | Actual HTTPS application URL                                                             |
| APP_KEY                                   | Unique private generated key; preserve across releases                                   |
| DB_*                                      | Dedicated production MySQL schema and credentials                                        |
| SESSION_DRIVER / SESSION_ENCRYPT          | database / true                                                                          |
| SESSION_SECURE_COOKIE / SESSION_SAME_SITE | true / lax                                                                               |
| QUEUE_CONNECTION / CACHE_STORE            | database / database                                                                      |
| MAIL_*                                    | Real authenticated mail transport and approved sender; log transport is development only |
| BROADCAST_CONNECTION                      | reverb                                                                                   |
| REVERB_APP_ID / KEY / SECRET              | Unique application credentials; secret server-side only                                  |
| REVERB_HOST / PORT / SCHEME               | Actual websocket hostname / 443 / https, reachable by browser and broadcasting worker    |
| REVERB_SERVER_HOST / PORT                 | 127.0.0.1 / 8080 behind TLS proxy                                                        |
| REVERB_ALLOWED_ORIGINS                    | Exact application browser hostname(s), comma separated; never wildcard                   |
| VITE_REVERB_*                             | Matching public key, external hostname, 443 and https at asset build time                |
| CARE_RETENTION_*                          | Disabled until approved category-specific policy; see privacy assessment                 |
| DEMO_PASSWORD                             | Unset; never seed demonstration accounts in production                                   |

If TLS terminates behind another proxy, configure trusted proxies for that specific infrastructure using Laravel's documented middleware configuration. Do not blindly trust client-supplied forwarding headers. The example [Nginx configuration](../deploy/nginx.conf.example) assumes TLS terminates at Nginx; substitute actual domains/certificates/socket paths and run `nginx -t` on the host. Certificates and HTTPS/WSS were not available for local validation.

## Release steps

1. Approve privacy/operator details, mail sender, backup/key storage and access policy. Test the release on isolated staging with synthetic fixtures.
2. Install locked dependencies with `composer install --no-dev --prefer-dist --no-interaction --optimize-autoloader` and `npm ci`. Build with `npm run build` using production public Reverb variables. Deploy `public/build`; omit `public/hot`, local tools, test artifacts and Vite service.
3. Back up data/private files and APP_KEY before migrations. Put the current deployment into a controlled maintenance window if required. Run `php artisan migrate --force`; run `php artisan db:seed --force` only to initialize/update reference catalogs after reviewing their intended values. Never run DemoSeeder or migrate:fresh on production.
4. Provision named administrators through `php artisan care:admin`; configure/confirm their MFA. Set the actual support contact in administrator System Settings and review Privacy/Terms with the responsible operator.
5. Run `php artisan config:cache`, `php artisan route:cache`, and `php artisan view:cache`. Do not put runtime `env()` reads outside configuration; changes require cache rebuild and service restart.
6. Install process management based on [Supervisor examples](../deploy/supervisor.conf.example). Keep worker timeout (60 seconds) below database queue retry_after (90 seconds). Restart/reload workers and Reverb after every code/config release: `php artisan queue:restart`, `php artisan reverb:restart`; the process manager restarts them.
7. Add a cron entry as the application service user: `* * * * * cd /srv/eldercare/current && /usr/bin/php8.5 artisan schedule:run >> /var/log/eldercare/scheduler.log 2>&1`. The policy-gated retention job uses Asia/Manila internally.
8. Verify `/up`, role login, admin MFA, private-record denial, a nonoverlapping booking, real mail verification/recovery, WSS subscription and message delivery, notifications, CSV and private attachment permissions. Check failed jobs and application/proxy logs before reopening traffic.

Monitor HTTP errors, MySQL capacity, queue backlog/failed jobs, Reverb availability, certificate expiry, free disk and backup completion. Keep private logs access-controlled and rotate/expire them under the approved policy. Alert on worker failure; a saved notification alone is not proof of mail or websocket delivery. Run dependency audits during maintenance. CI configuration includes MySQL and checks, but remote CI has not run without a repository/remote runner.

## Backup policy and restore procedure

The operator must approve recovery-point/recovery-time objectives and backup retention. Use consistent MySQL backups plus matching private files and the exact application key. Encrypt backups before transfer, restrict access, keep an off-host copy and a separately protected key copy. A successful dump is not a successful restore test.

Create an encrypted MySQL login path using `mysql_config_editor set --login-path=eldercare-backup --host=127.0.0.1 --user=BACKUP_USER --password`; enter the password privately. Restrict the resulting credential file. A dedicated backup user needs only the permissions necessary for the selected backup strategy. Do not embed passwords in shell commands or scripts.

Example logical backup (write only into a protected backup directory):

```text
mysqldump --login-path=eldercare-backup --single-transaction --quick --hex-blob --no-tablespaces --set-gtid-purged=OFF elder_care_direct --result-file=/protected/backup/eldercare.sql
```

Coordinate writes/private-file changes or use a consistent filesystem/database snapshot strategy. Include `storage/app/private` and required runtime configuration; encrypt the resulting archive with the operator's approved backup tooling. Verify checksums, off-host storage and monitoring. Do not serve backup files from `public/`.

Restore into a **new isolated schema/server**, never by experimenting against production:

1. Verify backup authenticity/checksums and decrypt in a private workspace. Disable outgoing mail, Reverb broadcasts, scheduler and workers in the recovery environment.
2. Restore SQL to the explicitly named recovery schema using a restricted MySQL client connection. A dump made without `--databases` avoids implicit CREATE DATABASE/USE statements; inspect it before importing. Restore matching private files and the original protected APP_KEY.
3. Configure the recovery app with the recovery database, array/log mail as appropriate and broadcasting disabled. Rebuild configuration caches for that environment. Never reuse cached production database configuration.
4. Compare table/record counts, relationships and migration versions; decrypt a known synthetic/private test value without printing it; retrieve an authorized private attachment; run a read-only health check. Verify users remain unable to access unrelated records. Record the actual outcome and elapsed recovery time.
5. Reapply authorized erasure decisions and current holds after a backup restore. Obtain the operator's release decision, update the production endpoint through the approved cutover procedure, and monitor closely. Keep a rollback path that restores the matching code/database/files/key together.

The development verification record documents the local isolated restore exercise separately from production backup infrastructure. Off-host encryption, scheduled backup execution, production TLS and external mail delivery require the actual hosting environment and remain release checks.

References checked against official guidance: [Laravel deployment](https://laravel.com/framework/docs/13.x/deployment), [queues](https://laravel.com/framework/docs/queues), [Reverb](https://laravel.com/docs/13.x/reverb), and [MySQL backup and recovery](https://dev.mysql.com/doc/refman/8.0/en/backup-and-recovery.html).
