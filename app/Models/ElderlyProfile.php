<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ElderlyProfile extends Model
{
    protected $fillable = ['family_id', 'full_name', 'date_of_birth', 'address', 'emergency_contact', 'care_instructions', 'archived_at'];

    protected $casts = ['date_of_birth' => 'date:Y-m-d', 'archived_at' => 'datetime', 'address' => 'encrypted', 'emergency_contact' => 'encrypted', 'care_instructions' => 'encrypted'];

    public function family(): BelongsTo
    {
        return $this->belongsTo(User::class, 'family_id');
    }

    public function appointments(): HasMany
    {
        return $this->hasMany(Appointment::class);
    }

    public function authorizedFamilies(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'elderly_family_access')->withPivot('permission');
    }

    public function needs(): BelongsToMany
    {
        return $this->belongsToMany(CareService::class, 'care_needs');
    }
}
