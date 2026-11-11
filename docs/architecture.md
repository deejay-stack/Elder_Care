# Architecture and database

The implementation is one Laravel 13 modular monolith. Fortify provides session authentication, verification, recovery and two-factor authentication. Inertia connects validated controller responses to React 19/TypeScript. MySQL 8 is the source of truth. Database queues run mail and broadcasts; Reverb/Echo subscribe only to server-authorized private channels. Tailwind/shadcn components and shared care components use a common teal/ivory design system.

## Modules and ownership

| Area                  | Server entry points                                                 | Business rules                                                                                                                        |
| --------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Identity              | Fortify actions, Settings controllers, account middleware           | Family/caregiver registration only; verified email; active status checked each request; protected admin console; production admin MFA |
| Discovery             | DirectoryController, CaregiverDirectory                             | Approved, active, verified accounts with offered services/hours; safe public field allowlist; indexed query filters and pagination    |
| Professional profiles | CaregiverController, admin CaregiverReviewController                | Owning caregiver edits; private documents; professional changes require re-verification; admin-only approval                          |
| Elderly records       | ElderlyController, ElderlyProfilePolicy, CareScope                  | Owner/editor changes; view grants; consent record; assignment-limited caregiver access                                                |
| Scheduling            | RequestController, BookingService, Scheduling, AssignmentController | Central lifecycle rules, transactional locks, idempotency, conflict validation, replacement rollback                                  |
| Monitoring            | ActivityController, AppointmentPolicy                               | Assigned caregiver during an active service; factual notes, task state and immutable activity history                                 |
| Communication         | MessageController, MessageInbox, ConversationPolicy                 | Two request participants; encrypted persistent history; deduplication; read watermark                                                 |
| Notifications         | CareUpdates, CareNotice, NotificationController, CareUpdated        | Synchronous database persistence inside business transactions; broadcasts after commit; owner-only read state                         |
| Administration        | Admin controllers, report/audit services                            | Protected role routes; database statistics; minimal exports; metadata-only communication oversight                                    |
| Retention             | care:retention, care:retention-hold, PurgePrivateFiles              | Disabled until policy approval; preview first; held identities excluded; retried private-file removal                                 |

Form Requests validate core mutations. Policies and gates enforce record access independently of frontend navigation. Complex workflows live in services, rather than React handlers. `routes/web.php`, `routes/settings.php` and `routes/channels.php` define the HTTP and broadcasting boundaries.

## ERD

```mermaid
erDiagram
    users ||--o| caregiver_profiles : presents
    users ||--o{ elderly_profiles : owns
    caregiver_profiles ||--o{ caregiver_credentials : submits
    caregiver_profiles ||--o{ caregiver_verifications : reviewed
    users ||--o{ caregiver_verifications : reviews
    caregiver_profiles ||--o{ caregiver_availability : offers
    caregiver_profiles ||--o{ caregiver_unavailable_dates : excludes
    caregiver_profiles ||--o{ caregiver_skill : has
    skills ||--o{ caregiver_skill : classifies
    caregiver_profiles ||--o{ caregiver_service : offers
    care_services ||--o{ caregiver_service : categorizes
    users ||--o{ elderly_family_access : receives
    elderly_profiles ||--o{ elderly_family_access : grants
    elderly_profiles ||--o{ care_needs : requires
    care_services ||--o{ care_needs : describes
    users ||--o{ service_requests : requests
    caregiver_profiles ||--o{ service_requests : receives
    elderly_profiles ||--o{ service_requests : beneficiary
    care_services ||--o{ service_requests : supports
    service_requests ||--o| appointments : confirms
    appointments ||--o{ care_tasks : plans
    appointments ||--o{ care_activity_logs : records
    care_tasks o|--o{ care_activity_logs : updates
    users ||--o{ care_activity_logs : authors
    service_requests ||--o| conversations : coordinates
    conversations ||--o{ conversation_participants : permits
    users ||--o{ conversation_participants : joins
    conversations ||--o{ messages : contains
    users ||--o{ messages : sends
    users ||--o{ notifications : receives
    users ||--o{ privacy_consents : acknowledges
    elderly_profiles o|--o{ privacy_consents : concerns
    users o|--o{ audit_logs : performs
```

Versioned migrations create foreign keys, pivot unique constraints, appointment/request uniqueness, per-family submission tokens, message deduplication, availability indexes and participant membership. Infrastructure tables cover sessions, reset tokens, passkeys, queues, failed jobs and cache. `system_settings` contains operational support settings. Roles/statuses are constrained application values on users; a separate permissions package is unnecessary for three defined roles. Credential rows hold private attachment metadata; a duplicate generic attachment table was unnecessary. Skills and services are reference catalogs, not strings containing unrelated entities.

## Scheduling and lifecycle

```mermaid
stateDiagram-v2
    [*] --> pending: family submits
    pending --> declined: caregiver declines
    pending --> cancelled: authorized cancellation
    pending --> scheduled: caregiver accepts, appointment created
    scheduled --> reschedule_requested: participant proposes time
    reschedule_requested --> scheduled: other participant approves or rejects
    scheduled --> cancelled: authorized cancellation
    reschedule_requested --> cancelled: authorized cancellation
    scheduled --> in_progress: assigned caregiver starts during agreed interval
    in_progress --> completed: assigned caregiver completes
```

Draft form data is local until submission; acceptance and scheduling occur atomically, so there is no misleading persisted intermediate accepted state. Requests and appointment states update in the same transaction. A replacement assignment cancels the old request and creates a new pending request and conversation in one transaction. Failure restores the original state. Existing conversation participants are never silently replaced.

UI input/display uses Asia/Manila, stored instants UTC. Services fit one Philippine calendar day. Weekly hours allow one continuous interval per day, with full-day time-off exceptions. Intervals are half-open: an appointment ending at 10:00 permits another starting at 10:00. Both caregiver overlaps and overlapping services for the same elderly person are rejected.

Booking operations lock the stable caregiver profile and elderly record, with participant account locks and bounded deadlock retries. This protects an empty schedule as well as existing appointments. The same service handles acceptance, availability checks and approved rescheduling. Proposed replacement time is checked again at approval; the current reservation remains intact until then. Pending requests are proposals, not reservations. Availability changes cannot invalidate already confirmed services. Idempotency tokens prevent repeated clicks from creating duplicate requests/messages. The MySQL concurrency test launches two independent PHP processes competing for the same caregiver.

## Privacy and realtime delivery

The family booking form can request a private monthly availability calendar from the same scheduling service. It combines saved hours, time off, future time and confirmed caregiver/authorized elderly conflicts into suggested slots. This read-only helper does not reserve time; the transaction remains authoritative at acceptance and approved rescheduling. See the [UI enhancement report](ui-enhancements.md).

Public discovery never includes beneficiary records, private contact details, messages or credential downloads. Caregiver access to elderly records requires a scheduled/in-progress assignment whose end is still in the future; completion/cancellation removes that access. Families see only owned/shared records. Administrators can review relevant care records and audit metadata, but cannot retrieve private conversations simply by being administrators.

Elderly addresses, emergency contacts and instructions; request requirements/reasons; activity notes; messages; verification notes; and audit metadata use Laravel authenticated application encryption. Identity names, dates and relational identifiers remain searchable structured fields and require protected database infrastructure. Credential originals stay under private local storage; profile photos are re-encoded JPEGs with metadata removed. Encrypted disks/backups and HTTPS remain operator deployment responsibilities. Passwords are hashed; sessions and queued recovery/verification jobs are encrypted.

`CareUpdated` broadcasts only a scope/identifier after commit, never a private message body. Authorized clients retrieve fresh data through protected HTTP routes. Database notification creation does not claim external mail delivery. Unread message state uses a message-ID watermark rather than a timestamp vulnerable to same-second races. Reverb reconnection resubscribes, and a 15-second refresh fallback preserves usable durable records if WebSockets are unavailable. This is online-first; offline editing and booking are excluded.

See [privacy impact assessment](privacy-impact.md), [test evidence](testing.md), and [production configuration](deployment.md).
