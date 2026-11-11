<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CaregiverCredential extends Model
{
    protected $fillable = ['caregiver_profile_id', 'title', 'issuer', 'file_path', 'original_name', 'mime_type', 'size', 'status'];

    protected $hidden = ['file_path'];

    public function profile(): BelongsTo
    {
        return $this->belongsTo(CaregiverProfile::class, 'caregiver_profile_id');
    }
}
