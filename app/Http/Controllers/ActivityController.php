<?php

namespace App\Http\Controllers;

use App\Http\Requests\Care\ActivityRequest;
use App\Models\Appointment;
use App\Services\Audit;
use App\Services\CareScope;
use App\Services\CareUpdates;
use App\Services\CareView;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;

class ActivityController extends Controller
{
    public function index(Request $request, CareView $view)
    {
        return Inertia::render('activities/index', ['appointments' => CareScope::appointments($request->user())->withCount(['tasks', 'tasks as completed_tasks_count' => fn ($q) => $q->where('status', 'completed'), 'activities'])->latest('starts_at')->paginate(15)
            ->through(fn ($a) => [...$view->appointment($a, $request->user()), 'tasks_count' => $a->tasks_count, 'completed_tasks_count' => $a->completed_tasks_count, 'activities_count' => $a->activities_count])]);
    }

    public function task(Request $request, Appointment $appointment)
    {
        $data = $request->validate(['title' => 'required|string|max:200']);
        DB::transaction(function () use ($request, $appointment, $data) {
            $appointment = Appointment::lockForUpdate()->findOrFail($appointment->id);
            Gate::authorize('record', $appointment);
            $task = $appointment->tasks()->create($data);
            Audit::record($request->user(), 'care_task.created', $task);
        });

        return back()->with('success', 'Care task added.');
    }

    public function store(ActivityRequest $request, Appointment $appointment)
    {
        DB::transaction(function () use ($request, $appointment) {
            $appointment = Appointment::lockForUpdate()->findOrFail($appointment->id);
            Gate::authorize('record', $appointment);
            $task = $request->validated('care_task_id') ? $appointment->tasks()->lockForUpdate()->findOrFail($request->validated('care_task_id')) : null;
            if ($task) {
                $task->update(['status' => $request->validated('task_status')]);
            }
            $activity = $appointment->activities()->create([
                'care_task_id' => $task?->id, 'caregiver_id' => $request->user()->id,
                'note' => $request->validated('note'), 'task_status' => $task ? $request->validated('task_status') : null, 'recorded_at' => now(),
            ]);
            Audit::record($request->user(), 'care_activity.recorded', $activity);
            CareUpdates::send([$appointment->request->family, $appointment->elderly->family], 'Care activity recorded', '/appointments/'.$appointment->id);
        }, 5);

        return back()->with('success', 'Care activity saved.');
    }
}
