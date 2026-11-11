<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CareActivityLog extends Model
{
    protected $fillable = ['appointment_id', 'care_task_id', 'caregiver_id', 'note', 'task_status', 'recorded_at'];

    protected $casts = ['note' => 'encrypted', 'recorded_at' => 'datetime'];

    public $timestamps = false;

    public function appointment(): BelongsTo
    {
        return $this->belongsTo(Appointment::class);
    }

    public function caregiver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'caregiver_id');
    }

    public function task(): BelongsTo
    {
        return $this->belongsTo(CareTask::class, 'care_task_id');
    }
}
