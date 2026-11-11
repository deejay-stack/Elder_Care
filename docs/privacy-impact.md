# Privacy impact assessment and operating policy

This is an engineering assessment for the implemented development system, not a legal compliance certification. Before collecting real personal information, the operator must identify the personal information controller, publish working contact details, establish the applicable legal basis for each processing purpose, approve retention periods, assess vendors and approve a response procedure for data-subject requests and incidents.

The design follows transparency, legitimate purpose and proportionality as described by the [National Privacy Commission's Data Privacy Act text](https://privacy.gov.ph/data%20-privacy-act/) and [implementing rules](https://privacy.gov.ph/implementing-rules-regulations-data-privacy-act-2012/). Consent checkboxes record acknowledgements and family authority; they do not independently establish every legal basis for processing another person's sensitive information.

## Processing register

| Data                                               | Purpose and access                                                      | Protection / retention decision                                                                                      |
| -------------------------------------------------- | ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Account identity, email, password                  | Authentication and accountable role access                              | Hashed passwords, encrypted sessions, verification, throttling; operator-approved inactive-account retention         |
| Professional biography, skills, area, availability | Public caregiver discovery after review                                 | Public allowlist and eligibility rules; changes cause re-review where relevant                                       |
| Credential originals and review notes              | Administrator verification; submitting caregiver can retrieve originals | Private authorized downloads; application-encrypted review notes; encrypted-volume deployment required for originals |
| Elderly name, DOB, family relationship             | Identify correct care beneficiary                                       | Owned/shared/assigned policy; no public exposure; historical retention reviewed separately                           |
| Address, emergency contact, instructions           | Carry out authorized nonmedical care                                    | Application encryption; assigned access ends with service justification                                              |
| Requests, appointments, tasks, activities          | Coordinate agreed service and maintain factual accountability           | Transactions, permission checks, encrypted free-text notes; minimal reports                                          |
| Conversation messages                              | Private family/caregiver coordination                                   | Participant-only retrieval/channel authorization; encrypted message body; admin metadata only                        |
| Notifications, audit records, consents             | Explain changes, document permissions and investigate operations        | Scoped recipients, encrypted audit metadata, private log access; approved retention/holds                            |
| Mail/reset links, backups, queued jobs             | Recovery, communication and resilience                                  | Private logs, encrypted sensitive queued jobs, separate backup-key protection and access controls                    |

There are no diagnosis, prescribing, emergency dispatch, GPS monitoring, payment or biometric functions. Test data is fictional. Public pages distinguish synthetic demonstrations from reviewed real professionals. Account fields and document collection should be reviewed regularly to avoid collecting unnecessary information.

## Risk controls and residual risks

| Risk                                 | Implemented control                                                                    | Operational requirement                                                               |
| ------------------------------------ | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Cross-family record exposure         | Server policies; explicit view/edit sharing; permission and workflow tests             | Periodic access review and prompt grant revocation                                    |
| Unassigned caregiver access          | Active assignment checks; access removed after completion/cancellation/end             | Review expired bookings and avoid excessive instructions                              |
| Forged professional status           | Admin-only review, approval checks, re-verification after profile/credential changes   | Actual credential validation by qualified authorized reviewers                        |
| Private chat interception            | Private channels, participant policy, encrypted body, ID-only broadcasts               | HTTPS/WSS, restricted origins and protected server/database access                    |
| Unauthorized administrative use      | Console-only provisioning; production MFA; role enforcement; audit logs                | Named accountable admins, training and infrastructure access controls                 |
| Credential abuse / malicious uploads | MIME/extension/size validation, private storage, nosniff downloads, re-encoded avatars | Patch image/PDF viewers; consider malware scanning before opening untrusted documents |
| Lost database/key                    | Authenticated application encryption                                                   | Encrypted backups, protected APP_KEY escrow and tested restoration                    |
| Excessive retention                  | Soft deactivation, explicit holds, policy-gated anonymization and retried file purge   | Approve lawful category-specific periods; address historical notes and backup expiry  |
| Network/worker outage                | Durable messages/notices, retries, reconnect and refresh fallback                      | Monitor queues, failed jobs, service availability and backups                         |

Audit records contain encrypted reasons where needed for accountability. Logs and database administrators still have powerful operational access; the app cannot prevent a server owner with database and application-key access from decrypting stored values. No technical-support login with implicit private-record access is provided.

## Retention and deletion procedure

Account deactivation blocks login and soft-deletes the account after active-care checks. It is not represented as immediate deletion of care history. Elderly profile archival is reversible and does not erase history. Authorized operators must assess a deletion/correction request, verify identity and authority, check active assignments, disputes and legal holds, then apply the approved category-specific policy.

Automated account-identity/credential cleanup is **disabled by default**. After policy approval, set positive `CARE_ACCOUNT_RETENTION_DAYS` and optionally `CARE_NOTIFICATION_RETENTION_DAYS`, with `CARE_RETENTION_POLICY_APPROVED=true`. Run `php artisan care:retention` first to preview eligible soft-deleted accounts. An operator can place/release an audited hold using `php artisan care:retention-hold USER_ID` and `--release`; the command requires a reason. Only trusted infrastructure operators should have command access.

`php artisan care:retention --execute` anonymizes eligible account identity, removes authentication secrets/passkeys/sessions/reset tokens, redacts professional identity/credential metadata, and queues encrypted private-file purge jobs after commit. Jobs retry failures; monitor failed jobs before reporting deletion completed. Held accounts are excluded. Configured old read notifications are purged except those belonging to held accounts. The scheduler runs the approved command at 02:30 Asia/Manila.

This command does **not** erase historical elderly records, care notes, messages, consent or audit history. Those linked records require a separate authorized assessment and controlled correction/redaction process to preserve other participants' rights and accountability. It is account anonymization, not a claim of complete anonymization of every historical association. Record the decision and scope privately. Extend category-specific automation only after the operator approves those retention rules. Backups must expire under the same approved policy; following a restore, reapply authorized erasures before reopening access.

## Incidents and release approval

Restrict affected accounts, preserve necessary evidence under a hold, identify the data/people affected, contain the technical cause, and obtain the controller's privacy/legal assessment of required notification and remediation. Never expose incident notes, credential files or private chat through a general support role. External notifications and real data collection require the operator's process; none were sent during development.

Release approval must record the responsible controller/contact, lawful processing grounds, vendor/hosting review, retention schedule, backup/restore exercise, access review and incident owner. The public privacy/contact pages contain development disclosures until those real details are configured and reviewed.
