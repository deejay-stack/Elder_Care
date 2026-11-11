<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Appointment;
use App\Models\CaregiverProfile;
use App\Models\ServiceRequest;
use App\Models\User;
use Inertia\Inertia;

class DashboardController extends Controller
{
    public function __invoke()
    {
        return Inertia::render('admin/dashboard', ['statistics' => [
            ['label' => 'Registered families', 'value' => User::where('role', 'family')->count()],
            ['label' => 'Caregiver accounts', 'value' => User::where('role', 'caregiver')->count()],
            ['label' => 'Pending verifications', 'value' => CaregiverProfile::where('review_status', 'pending')->count()],
            ['label' => 'Approved caregivers', 'value' => CaregiverProfile::eligible()->count()],
            ['label' => 'Pending requests', 'value' => ServiceRequest::where('status', 'pending')->count()],
            ['label' => 'Confirmed appointments', 'value' => Appointment::where('status', 'scheduled')->count()],
            ['label' => 'Completed services', 'value' => Appointment::where('status', 'completed')->count()],
            ['label' => 'Cancelled appointments', 'value' => Appointment::where('status', 'cancelled')->count()],
        ]]);
    }
}
