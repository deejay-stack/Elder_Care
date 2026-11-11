<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PrivacyConsent extends Model
{
    protected $fillable = ['user_id', 'elderly_profile_id', 'purpose', 'notice_version', 'accepted_at'];

    protected $casts = ['accepted_at' => 'datetime'];

    public $timestamps = false;
}
