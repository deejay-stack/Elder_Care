<?php

namespace App\Services;

use App\Models\Appointment;
use App\Models\ElderlyProfile;
use App\Models\ServiceRequest;
use App\Models\User;

class CareScope
{
    public static function requests(User $user)
    {
        return ServiceRequest::query()->when(! $user->isAdmin(), function ($query) use ($user) {
            $user->role === 'caregiver'
                ? $query->whereHas('caregiver', fn ($q) => $q->where('user_id', $user->id))
                : $query->where('family_id', $user->id);
        });
    }

    public static function appointments(User $user)
    {
        return Appointment::query()->when(! $user->isAdmin(), function ($query) use ($user) {
            if ($user->role === 'caregiver') {
                $query->whereHas('caregiver', fn ($q) => $q->where('user_id', $user->id));
            } else {
                $query->where(fn ($q) => $q->whereHas('request', fn ($r) => $r->where('family_id', $user->id))
                    ->orWhereHas('elderly', fn ($e) => $e->where('family_id', $user->id)->orWhereHas('authorizedFamilies', fn ($f) => $f->where('user_id', $user->id))));
            }
        });
    }

    public static function elderly(User $user)
    {
        return ElderlyProfile::query()->when(! $user->isAdmin(), function ($query) use ($user) {
            if ($user->role === 'caregiver') {
                $query->whereHas('appointments', fn ($q) => $q->whereIn('status', ['scheduled', 'in_progress'])
                    ->where('ends_at', '>=', now())->whereHas('caregiver', fn ($c) => $c->where('user_id', $user->id)));
            } else {
                $query->where(fn ($q) => $q->where('family_id', $user->id)->orWhereHas('authorizedFamilies', fn ($f) => $f->where('user_id', $user->id)));
            }
        });
    }
}
