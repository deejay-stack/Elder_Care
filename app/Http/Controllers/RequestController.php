<?php

namespace App\Http\Controllers;

use App\Http\Requests\Care\BookingRequest;
use App\Http\Requests\Care\TransitionRequest;
use App\Models\CaregiverProfile;
use App\Models\ServiceRequest;
use App\Services\BookingService;
use App\Services\CareScope;
use App\Services\CareView;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;
use Inertia\Inertia;

class RequestController extends Controller
{
    public function index(Request $request, CareView $view)
    {
        $status = $request->validate(['status' => 'nullable|in:pending,scheduled,declined,cancelled,reschedule_requested,in_progress,completed'])['status'] ?? null;

        return Inertia::render('requests/index', ['requests' => CareScope::requests($request->user())->with(['family', 'caregiver.user', 'elderly', 'service', 'appointment', 'conversation'])
            ->when($status, fn ($q) => $q->where('status', $status))->latest()->paginate(15)->withQueryString()->through(fn ($booking) => $view->request($booking, $request->user())), 'filterStatus' => $status]);
    }

    public function create(Request $request)
    {
        abort_unless($request->user()->role === 'family', 403);
        $data = $request->validate(['caregiver' => 'required|integer']);
        $caregiver = CaregiverProfile::eligible()->with(['user', 'services'])->findOrFail($data['caregiver']);

        return Inertia::render('requests/create', [
            'caregiver' => ['id' => $caregiver->id, 'name' => $caregiver->user->name],
            'elderlyProfiles' => CareScope::elderly($request->user())->whereNull('archived_at')->get()->filter(fn ($e) => Gate::allows('update', $e))->map->only(['id', 'full_name'])->values(),
            'services' => $caregiver->services()->where('active', true)->get(['care_services.id', 'name']),
            'submissionToken' => Str::uuid()->toString(),
        ]);
    }

    public function store(BookingRequest $request, BookingService $service)
    {
        $booking = $service->create($request->user(), $request->validated());

        return redirect('/requests/'.$booking->id)->with('success', 'Care request recorded. The caregiver will review your request.');
    }

    public function show(Request $request, ServiceRequest $serviceRequest, CareView $view)
    {
        Gate::authorize('view', $serviceRequest);
        $appointment = $serviceRequest->appointment;
        $isCaregiver = $serviceRequest->caregiver->user_id === $request->user()->id;
        $actions = match ($serviceRequest->status) {
            'pending' => $isCaregiver ? ['accept', 'decline'] : ['cancel'],
            'scheduled' => ['reschedule', 'cancel', ...($isCaregiver && $appointment?->starts_at <= now() && $appointment?->ends_at->isFuture() ? ['start'] : [])],
            'reschedule_requested' => ['cancel', ...($appointment->proposed_by !== $request->user()->id || $request->user()->isAdmin() ? ['approve_reschedule', 'reject_reschedule'] : [])],
            'in_progress' => $isCaregiver ? ['complete'] : [],
            default => [],
        };

        return Inertia::render('requests/show', ['booking' => $view->request($serviceRequest, $request->user()), 'appointment' => $appointment ? $view->appointment($appointment, $request->user()) : null, 'actions' => $actions,
            'canReassign' => $request->user()->isAdmin() && in_array($serviceRequest->status, ['pending', 'scheduled', 'reschedule_requested']),
            'replacementCaregivers' => $request->user()->isAdmin() ? CaregiverProfile::eligible()->whereKeyNot($serviceRequest->caregiver_profile_id)->whereHas('services', fn ($q) => $q->where('care_services.id', $serviceRequest->care_service_id)->where('active', true))->with('user:id,name')->get()->map(fn ($p) => ['id' => $p->id, 'name' => $p->user->name]) : [],
        ]);
    }

    public function update(TransitionRequest $request, ServiceRequest $serviceRequest, BookingService $service)
    {
        $service->transition($request->user(), $serviceRequest, $request->validated());

        return back()->with('success', 'Request and appointment records updated.');
    }
}
