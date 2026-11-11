<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;

class Audit
{
    public static function record(?User $actor, string $action, Model $subject, array $metadata = []): void
    {
        $key = $subject->getKey();
        if ($key !== null && ! is_numeric($key)) {
            $metadata['subject_key'] = (string) $key;
        }
        AuditLog::create([
            'actor_id' => $actor?->id, 'action' => $action,
            'subject_type' => class_basename($subject), 'subject_id' => is_numeric($key) ? $key : null,
            'metadata' => $metadata, 'created_at' => now(),
        ]);
    }
}
