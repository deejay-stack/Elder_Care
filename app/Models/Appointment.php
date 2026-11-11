<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Appointment extends Model
{
    protected $fillable = ['service_request_id', 'caregiver_profile_id', 'elderly_profile_id', 'starts_at', 'ends_at', 'status', 'proposed_start', 'proposed_end', 'proposed_by', 'change_reason', 'completed_at'];

    protected $casts = ['starts_at' => 'datetime', 'ends_at' => 'datetime', 'proposed_start' => 'datetime', 'proposed_end' => 'datetime', 'completed_at' => 'datetime', 'change_reason' => 'encrypted'];

    public function request(): BelongsTo
    {
        return $this->belongsTo(ServiceRequest::class, 'service_request_id');
    }

    public function caregiver(): BelongsTo
    {
        return $this->belongsTo(CaregiverProfile::class, 'caregiver_profile_id');
    }

    public function elderly(): BelongsTo
    {
        return $this->belongsTo(ElderlyProfile::class, 'elderly_profile_id');
    }

    public function tasks(): HasMany
    {
        return $this->hasMany(CareTask::class);
    }

    public function activities(): HasMany
    {
        return $this->hasMany(CareActivityLog::class);
    }
}
