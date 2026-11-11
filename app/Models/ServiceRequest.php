<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

class ServiceRequest extends Model
{
    protected $fillable = ['family_id', 'caregiver_profile_id', 'elderly_profile_id', 'care_service_id', 'requirements', 'starts_at', 'ends_at', 'status', 'submission_token'];

    protected $casts = ['starts_at' => 'datetime', 'ends_at' => 'datetime', 'requirements' => 'encrypted', 'status_reason' => 'encrypted'];

    public function family(): BelongsTo
    {
        return $this->belongsTo(User::class, 'family_id');
    }

    public function caregiver(): BelongsTo
    {
        return $this->belongsTo(CaregiverProfile::class, 'caregiver_profile_id');
    }

    public function elderly(): BelongsTo
    {
        return $this->belongsTo(ElderlyProfile::class, 'elderly_profile_id');
    }

    public function service(): BelongsTo
    {
        return $this->belongsTo(CareService::class, 'care_service_id');
    }

    public function appointment(): HasOne
    {
        return $this->hasOne(Appointment::class);
    }

    public function conversation(): HasOne
    {
        return $this->hasOne(Conversation::class);
    }
}
