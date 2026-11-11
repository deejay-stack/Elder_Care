<?php

namespace App\Policies;

use App\Models\CaregiverProfile;
use App\Models\User;

class CaregiverProfilePolicy
{
    public function update(User $user, CaregiverProfile $profile): bool
    {
        return $user->role === 'caregiver' && $user->id === $profile->user_id;
    }

    public function review(User $user, CaregiverProfile $profile): bool
    {
        return $user->isAdmin();
    }
}
