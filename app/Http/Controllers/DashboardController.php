<?php

namespace App\Http\Controllers;

use App\Services\CareScope;
use App\Services\CareView;
use Illuminate\Http\Request;
use Inertia\Inertia;

class DashboardController extends Controller
{
    public function __invoke(Request $request, CareView $view)
    {
        if ($request->user()->isAdmin()) {
            return redirect('/admin');
        }
        $appointments = CareScope::appointments($request->user());

        return Inertia::render('dashboard', [
            'statistics' => [
                ['label' => 'Upcoming appointments', 'value' => (clone $appointments)->where('status', 'scheduled')->where('ends_at', '>=', now())->count()],
                ['label' => 'Pending requests', 'value' => CareScope::requests($request->user())->where('status', 'pending')->count()],
                ['label' => 'Completed services', 'value' => (clone $appointments)->where('status', 'completed')->count()],
                ['label' => 'Elderly profiles', 'value' => CareScope::elderly($request->user())->whereNull('archived_at')->count()],
            ],
            'upcoming' => (clone $appointments)->whereIn('status', ['scheduled', 'in_progress'])->where('ends_at', '>=', now())->orderBy('starts_at')->limit(5)->get()->map(fn ($a) => $view->appointment($a, $request->user())),
            'caregiverStatus' => $request->user()->caregiverProfile?->review_status,
        ]);
    }
}
