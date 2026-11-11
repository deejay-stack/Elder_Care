<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class CaregiverProfile extends Model
{
    protected $fillable = ['user_id', 'biography', 'service_area', 'years_experience', 'photo_path', 'review_status', 'verified_at', 'is_demo'];

    protected $casts = ['verified_at' => 'datetime', 'is_demo' => 'boolean', 'years_experience' => 'integer'];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function credentials(): HasMany
    {
        return $this->hasMany(CaregiverCredential::class);
    }

    public function verifications(): HasMany
    {
        return $this->hasMany(CaregiverVerification::class);
    }

    public function availability(): HasMany
    {
        return $this->hasMany(CaregiverAvailability::class);
    }

    public function unavailableDates(): HasMany
    {
        return $this->hasMany(CaregiverUnavailableDate::class);
    }

    public function appointments(): HasMany
    {
        return $this->hasMany(Appointment::class);
    }

    public function skills(): BelongsToMany
    {
        return $this->belongsToMany(Skill::class, 'caregiver_skill');
    }

    public function services(): BelongsToMany
    {
        return $this->belongsToMany(CareService::class, 'caregiver_service');
    }

    public function scopeEligible($query)
    {
        return $query->where('review_status', 'approved')->whereHas('user', fn ($q) => $q->where('status', 'active')->where('role', 'caregiver')->whereNotNull('email_verified_at'))
            ->whereHas('services', fn ($q) => $q->where('active', true))->whereHas('availability');
    }
}
