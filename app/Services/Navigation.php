<?php

namespace App\Services;

use App\Models\User;

class Navigation
{
    public static function for(?User $user): array
    {
        if (! $user) {
            return [];
        }
        $items = match ($user->role) {
            'admin' => ['Overview' => '/admin', 'User management' => '/admin/users', 'Caregiver management' => '/admin/caregivers', 'Verification requests' => '/admin/caregivers?status=pending', 'Elderly client records' => '/elderly', 'Service requests' => '/requests', 'Appointments' => '/appointments', 'Care monitoring' => '/activities', 'Communications metadata' => '/admin/communications', 'Notifications' => '/notifications', 'Reports' => '/admin/reports', 'Activity logs' => '/admin/audit', 'System settings' => '/admin/settings'],
            'caregiver' => ['Overview' => '/dashboard', 'My profile' => '/caregiver/profile', 'Qualifications' => '/caregiver/profile#qualifications', 'Availability' => '/caregiver/availability', 'Service requests' => '/requests', 'Appointments' => '/appointments', 'Assigned elderly clients' => '/elderly', 'Care activities' => '/activities', 'Messages' => '/messages', 'Notifications' => '/notifications'],
            default => ['Overview' => '/dashboard', 'Find caregivers' => '/caregivers', 'Elderly profiles' => '/elderly', 'Service requests' => '/requests', 'Appointments' => '/appointments', 'Care activities' => '/activities', 'Messages' => '/messages', 'Notifications' => '/notifications'],
        };
        $items['Account settings'] = '/settings/profile';

        return collect($items)->map(fn ($href, $label) => compact('href', 'label'))->values()->all();
    }
}
