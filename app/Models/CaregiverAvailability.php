<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CaregiverAvailability extends Model
{
    protected $fillable = ['caregiver_profile_id', 'weekday', 'starts_at', 'ends_at'];

    protected $casts = ['weekday' => 'integer'];

    protected $table = 'caregiver_availability';

    public $timestamps = false;

    protected function startsAt(): Attribute
    {
        return $this->timeOfDay();
    }

    protected function endsAt(): Attribute
    {
        return $this->timeOfDay();
    }

    private function timeOfDay(): Attribute
    {
        // Weekly hours are local clock times, not dates or UTC instants.
        $normalize = static fn (?string $value): ?string => $value !== null && strlen($value) === 5 ? $value.':00' : $value;

        return Attribute::make(get: $normalize, set: $normalize);
    }

    public function profile(): BelongsTo
    {
        return $this->belongsTo(CaregiverProfile::class, 'caregiver_profile_id');
    }
}
