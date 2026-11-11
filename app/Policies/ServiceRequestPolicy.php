<?php

namespace App\Policies;

use App\Models\ServiceRequest;
use App\Models\User;

class ServiceRequestPolicy
{
    public function view(User $user, ServiceRequest $request): bool
    {
        return $user->isAdmin() || $request->family_id === $user->id || $request->caregiver->user_id === $user->id;
    }
}
