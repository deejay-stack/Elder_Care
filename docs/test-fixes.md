# Database compatibility fixes before deployment

Verified on 10 November 2026, Asia/Manila. Changes are limited to the reported migration and availability defects, focused regression tests and verification documentation. Existing assertions were retained.

## Exact root causes

### Indexed-column rollback

`2026_11_09_000001_create_care_profiles.php` adds `users.role` and `users.status`, each with an index, and `deleted_at`. Its `down()` method previously dropped these columns without first dropping their indexes. Laravel's installed SQLite grammar uses native `ALTER TABLE ... DROP COLUMN` on supported SQLite versions. SQLite rejects dropping `role` while `users_role_index` still references it. The same issue would subsequently affect `users_status_index`.

`BookingConcurrencyTest` intentionally skips its concurrency body on SQLite, but `DatabaseMigrations` still rolls back during teardown. That teardown raised the schema error. Both retention tests use the same migration lifecycle, so they failed from the same rollback defect rather than a retention-policy defect.

The fix explicitly drops the role and status indexes immediately before removing their corresponding columns in `down()`. The `up()` definitions and their essential indexes remain intact. No constraint bypass or production data operation was added.

### Availability time representation

The HTTP form and `AvailabilityRequest` accept clock times as `H:i`. `saveAvailability()` passes validated values into Eloquent. MySQL `TIME` normalizes `09:00` to `09:00:00`; SQLite retains the submitted text. The model previously had no normalization, so identical operations produced different PHP values across database drivers.

This also matters to scheduling: SQL comparisons use `H:i:s`. A SQLite closing time stored as `17:00` sorts before `17:00:00`, which can incorrectly reject a service ending exactly at the available closing time.

Model attributes now normalize minute-only `starts_at` and `ends_at` to `H:i:s` on write and read. Already supplied seconds are preserved. These remain local weekly clock times; no artificial date or UTC/timezone conversion is introduced. Request validation stays `H:i`, and existing React time inputs continue displaying `H:i` using their existing minute formatting. Appointment timestamp storage and Asia/Manila conversion are unchanged.

## Complete migration history reviewed

| Migration                                                     | Responsibility / rollback relationship                                                                                                  |
| ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `0001_01_01_000000_create_users_table.php`                    | Base users, unique email, recovery tokens and sessions; no role column                                                                  |
| `0001_01_01_000001_create_cache_table.php`                    | Cache and locks                                                                                                                         |
| `0001_01_01_000002_create_jobs_table.php`                     | Queue, batches and failed jobs                                                                                                          |
| `2024_01_01_000000_create_passkeys_table.php`                 | Passkeys referencing users                                                                                                              |
| `2025_08_14_170933_add_two_factor_columns_to_users_table.php` | Two-factor fields; no role/index change                                                                                                 |
| `2026_11_09_000001_create_care_profiles.php`                  | Sole migration creating/removing role, status and their indexes; also profiles, qualifications, availability, family access and consent |
| `2026_11_09_000002_create_care_bookings.php`                  | Requests, appointments, tasks and activity records                                                                                      |
| `2026_11_09_000003_create_communication_and_audit.php`        | Conversations, messages, notifications, audits and settings                                                                             |
| `2026_11_09_000004_add_message_read_watermark.php`            | Participant read watermark                                                                                                              |
| `2026_11_09_000005_encrypt_audit_metadata.php`                | Audit metadata storage/encryption conversion                                                                                            |
| `2026_11_09_000006_add_request_coordination_reason.php`       | Request status reason                                                                                                                   |
| `2026_11_09_000007_add_retention_controls.php`                | User privacy hold and anonymization timestamp; no role/index change                                                                     |

Reverse migration ordering already removes dependent care tables before profile tables. The defect was the index/column ordering inside the profile migration's rollback, not the chronological migration filenames.

## Files modified

| File                                                             | Change                                                                                                                |
| ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `database/migrations/2026_11_09_000001_create_care_profiles.php` | Drop both referencing indexes before their columns during rollback                                                    |
| `app/Models/CaregiverAvailability.php`                           | Shared time-only normalization for both availability attributes                                                       |
| `tests/Feature/Care/MigrationCompatibilityTest.php`              | New rollback/reapply regression on both engines; preserves a synthetic base user and checks role/status/email indexes |
| `tests/Feature/Care/AvailabilityFormattingTest.php`              | New raw storage, model, serialized page-prop and exact opening/closing-boundary regressions                           |
| `docs/test-fixes.md`                                             | Root causes, migration history, changes, evidence and deployment assessment                                           |
| `docs/testing.md`                                                | Current test-fix results linked above earlier verification history                                                    |

No frontend, scheduling service, controller, validation rule, existing assertion, environment secret or existing application data was changed. Ignored `.tools` contains supporting browser/readiness scripts and test evidence.

## Executed verification

The initial targeted SQLite run reproduced one availability assertion failure and three migration teardown errors. After the fixes:

| Check                                                   | Actual result                                                                                                                                                                     | Status        |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| Original `BookingConcurrencyTest`, SQLite, individually | No migration error; one intentional MySQL-only skip                                                                                                                               | Expected skip |
| Original availability workflow, individually            | 1 passed, 21 assertions; original `09:00:00` assertion unchanged                                                                                                                  | Pass          |
| Original retention policy/dry-run case, individually    | 1 passed, 4 assertions                                                                                                                                                            | Pass          |
| Original retention cleanup/hold case, individually      | 1 passed, 7 assertions                                                                                                                                                            | Pass          |
| New migration/availability regressions on SQLite        | 3 passed, 43 assertions                                                                                                                                                           | Pass          |
| Full SQLite suite                                       | **83 passed, 1 intentional skip, 541 assertions**, zero failures/errors; 16.79 seconds                                                                                            | Pass          |
| Isolated MySQL concurrency case                         | **1 passed, 3 assertions**; two independent acceptance processes exited success/conflict, exactly one appointment and scheduled request persisted                                 | Pass          |
| New migration/availability regressions on MySQL         | 3 passed, 43 assertions                                                                                                                                                           | Pass          |
| Full MySQL suite                                        | **84 passed, 544 assertions**, zero failures/errors/skips; 68.92 seconds                                                                                                          | Pass          |
| Frontend production build                               | 2,780 modules compiled successfully with portable PHP available to Wayfinder                                                                                                      | Pass          |
| PHP formatting                                          | Pint check passed                                                                                                                                                                 | Pass          |
| Microsoft Edge with production assets                   | Landing, caregiver login, dashboard, availability and logout succeeded; server props `HH:mm:ss`, inputs `HH:mm`; no captured asset/runtime errors; no availability save submitted | Pass          |
| Application schema read-only check                      | Application database is separate from the test schema; role and status indexes remain present                                                                                     | Pass          |

SQLite is not used as evidence for row-lock concurrency. The MySQL test uses separate PHP processes and the dedicated `elder_care_direct_test` schema; both the test bootstrap and child process guard reject an unrelated MySQL database. Migration rollback/reapply commands ran only inside isolated test databases. The application database was inspected read-only for its indexes; browser authentication used fictional local credentials.

Local JUnit evidence: `.tools/sqlite-failures-before.xml`, `.tools/fix-booking-sqlite.xml`, `.tools/fix-availability-sqlite.xml`, `.tools/fix-retention-policy-sqlite.xml`, `.tools/fix-retention-hold-sqlite.xml`, `.tools/database-regressions-sqlite.xml`, `.tools/fix-full-sqlite.xml`, `.tools/fix-booking-mysql.xml`, `.tools/database-regressions-mysql.xml` and `.tools/fix-full-mysql.xml`. Browser verification script: `.tools/test-fix-browser.mjs`; screenshot: `.tools/fix-browser-availability.png`.

## Remaining issues and deployment readiness

The reported test failures are resolved. The application code passes the required release tests and runs correctly locally using production frontend assets. The only SQLite skip is intentional and its actual behavior is verified on MySQL. The existing complete browser suite was not rerun for this targeted backend fix; the current browser smoke check specifically verifies application startup and the affected availability presentation.

**The current environment is not a production deployment configuration.** A read-only check confirms `APP_ENV=local`, debug enabled, an HTTP application URL, log-only email and no approved retention policy. Production release still requires production environment/debug settings, HTTPS/WSS, actual mail delivery, operator/privacy configuration and infrastructure checks described in [deployment.md](deployment.md) and [limitations.md](limitations.md). No production host was provided or validated. No public deployment was performed.

The rollback fix needs no forward migration on an already migrated MySQL database: its existing indexes remain correct. Deploy the updated code through the normal release process; do not roll back or recreate the application database to apply this fix.
