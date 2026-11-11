<?php

namespace App\Policies;

use App\Models\Appointment;
use App\Models\User;
use Illuminate\Support\Facades\Gate;

class AppointmentPolicy
{
    public function view(User $user, Appointment $appointment): bool
    {
        return $user->isAdmin() || $appointment->request->family_id === $user->id || $appointment->caregiver->user_id === $user->id
            || ($user->role === 'family' && Gate::forUser($user)->allows('view', $appointment->elderly));
    }

    public function record(User $user, Appointment $appointment): bool
    {
        return $appointment->caregiver->user_id === $user->id
            && $appointment->status === 'in_progress' && $appointment->ends_at->isFuture();
    }
}
