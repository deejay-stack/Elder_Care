<?php

namespace App\Http\Controllers;

use App\Models\Appointment;
use App\Services\CareScope;
use App\Services\CareView;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;

class AppointmentController extends Controller
{
    public function index(Request $request, CareView $view)
    {
        $filters = $request->validate(['view' => 'nullable|in:list,calendar', 'month' => 'nullable|date_format:Y-m', 'status' => 'nullable|in:scheduled,in_progress,completed,cancelled']);
        $month = CarbonImmutable::createFromFormat('!Y-m', $filters['month'] ?? now('Asia/Manila')->format('Y-m'), 'Asia/Manila');
        $query = CareScope::appointments($request->user())->with(['request.family', 'request.caregiver.user', 'request.elderly', 'request.service', 'request.conversation'])->when($filters['status'] ?? null, fn ($q, $status) => $q->where('status', $status));
        $calendar = ($filters['view'] ?? 'list') === 'calendar'
            ? (clone $query)->where('starts_at', '>=', $month->utc())->where('starts_at', '<', $month->addMonth()->utc())->orderBy('starts_at')->get()->map(fn ($a) => $view->appointment($a, $request->user())) : [];

        return Inertia::render('appointments/index', [
            'appointments' => $query->orderByDesc('starts_at')->paginate(20)->withQueryString()->through(fn ($a) => $view->appointment($a, $request->user())),
            'calendarItems' => $calendar, 'month' => $month->format('Y-m'), 'view' => $filters['view'] ?? 'list',
        ]);
    }

    public function show(Request $request, Appointment $appointment, CareView $view)
    {
        Gate::authorize('view', $appointment);

        return Inertia::render('appointments/show', [
            'appointment' => $view->appointment($appointment, $request->user()),
            'elderly' => Gate::allows('view', $appointment->elderly) ? $appointment->elderly->only(['id', 'full_name', 'address', 'emergency_contact', 'care_instructions']) : null,
            'tasks' => $appointment->tasks()->orderBy('id')->get(['id', 'title', 'status']),
            'activities' => $appointment->activities()->with('caregiver:id,name')->latest('recorded_at')->paginate(20)->through(fn ($a) => ['id' => $a->id, 'note' => $a->note, 'task_status' => $a->task_status, 'recorded_at' => $a->recorded_at->toISOString(), 'author' => $a->caregiver?->name ?? 'Former caregiver']),
        ]);
    }
}
