<?php

namespace App\Policies;

use App\Models\ElderlyProfile;
use App\Models\User;

class ElderlyProfilePolicy
{
    public function view(User $user, ElderlyProfile $profile): bool
    {
        return $this->update($user, $profile)
            || $profile->authorizedFamilies()->where('user_id', $user->id)->exists()
            || $profile->appointments()->whereIn('status', ['scheduled', 'in_progress'])
                ->where('ends_at', '>=', now())->whereHas('caregiver', fn ($q) => $q->where('user_id', $user->id))->exists();
    }

    public function create(User $user): bool
    {
        return $user->role === 'family';
    }

    public function update(User $user, ElderlyProfile $profile): bool
    {
        return $user->isAdmin() || $profile->family_id === $user->id
            || $profile->authorizedFamilies()->where('user_id', $user->id)->wherePivot('permission', 'edit')->exists();
    }
}
