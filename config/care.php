<?php

return [
    // Enable scheduled erasure only after the operator approves a documented policy.
    'retention_policy_approved' => (bool) env('CARE_RETENTION_POLICY_APPROVED', false),
    'account_retention_days' => (int) env('CARE_ACCOUNT_RETENTION_DAYS', 0),
    'notification_retention_days' => (int) env('CARE_NOTIFICATION_RETENTION_DAYS', 0),
];
