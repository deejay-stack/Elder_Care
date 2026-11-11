<?php

namespace App\Services;

use App\Models\Appointment;
use App\Models\CaregiverProfile;
use App\Models\CareService;
use App\Models\ElderlyProfile;
use App\Models\ServiceRequest;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

class BookingService
{
    public function __construct(private Scheduling $scheduling) {}

    public function create(User $family, array $data, ?User $actor = null): ServiceRequest
    {
        $actor ??= $family;
        abort_unless($actor->id === $family->id || $actor->isAdmin(), 403);
        abort_unless($family->role === 'family' && $family->status === 'active', 403);

        return DB::transaction(function () use ($family, $data, $actor) {
            // This stable row serializes reservations even when no appointment exists.
            $caregiver = CaregiverProfile::eligible()->lockForUpdate()->findOrFail($data['caregiver_profile_id']);
            $participants = User::whereIn('id', [$family->id, $caregiver->user_id])->orderBy('id')->lockForUpdate()->get();
            $this->ensure($participants->count() === 2 && $participants->every(fn ($user) => $user->status === 'active'), 'Both participant accounts must be active.');
            $existing = ServiceRequest::where('family_id', $family->id)->where('submission_token', $data['submission_token'])->first();
            if ($existing) {
                return $existing;
            }
            $elderly = ElderlyProfile::lockForUpdate()->findOrFail($data['elderly_profile_id']);
            Gate::forUser($family)->authorize('update', $elderly);
            $this->ensure(! $elderly->archived_at, 'This elderly profile is archived.');
            $service = CareService::where('active', true)->findOrFail($data['care_service_id']);
            $this->ensure($caregiver->services()->where('care_services.id', $service->id)->exists(), 'This caregiver does not offer the selected service.');
            $start = $this->scheduling->instant($data['starts_at']);
            $end = $this->scheduling->instant($data['ends_at']);
            $this->scheduling->assertSlot($caregiver, $elderly->id, $start, $end);
            $booking = ServiceRequest::create([
                'family_id' => $family->id, 'caregiver_profile_id' => $caregiver->id,
                'elderly_profile_id' => $elderly->id, 'care_service_id' => $service->id,
                'requirements' => $data['requirements'], 'starts_at' => $start, 'ends_at' => $end,
                'status' => 'pending', 'submission_token' => $data['submission_token'],
            ]);
            $conversation = $booking->conversation()->create([]);
            $conversation->participants()->sync([$family->id, $caregiver->user_id]);
            CareUpdates::send([$caregiver->user], 'New care request', '/requests/'.$booking->id);
            Audit::record($actor, 'request.created', $booking);

            return $booking;
        }, 5);
    }

    public function transition(User $actor, ServiceRequest $booking, array $data): ServiceRequest
    {
        Gate::forUser($actor)->authorize('view', $booking);

        return DB::transaction(function () use ($actor, $booking, $data) {
            $booking = ServiceRequest::lockForUpdate()->findOrFail($booking->id);
            $caregiver = CaregiverProfile::lockForUpdate()->findOrFail($booking->caregiver_profile_id);
            $elderly = ElderlyProfile::lockForUpdate()->findOrFail($booking->elderly_profile_id);
            $appointment = $booking->appointment()->lockForUpdate()->first();
            $isCaregiver = $caregiver->user_id === $actor->id;
            $action = $data['action'];
            $before = $booking->status;

            if ($action === 'accept') {
                abort_unless($isCaregiver, 403);
                $this->ensure($before === 'pending', 'Only a pending request may be accepted.');
                $this->ensure(! $elderly->archived_at && $booking->family?->status === 'active', 'The family and elderly profile must be active.');
                $this->ensure(CaregiverProfile::eligible()->whereKey($caregiver->id)->exists(), 'An approved active caregiver is required.');
                $this->scheduling->assertSlot($caregiver, $booking->elderly_profile_id, CarbonImmutable::parse($booking->starts_at), CarbonImmutable::parse($booking->ends_at));
                $appointment = $booking->appointment()->create([
                    'caregiver_profile_id' => $caregiver->id, 'elderly_profile_id' => $booking->elderly_profile_id,
                    'starts_at' => $booking->starts_at, 'ends_at' => $booking->ends_at, 'status' => 'scheduled',
                ]);
                foreach (['Review agreed care instructions', 'Provide agreed assistance', 'Share a factual care update'] as $title) {
                    $appointment->tasks()->create(['title' => $title]);
                }
                $booking->status = 'scheduled';
            } elseif ($action === 'decline') {
                abort_unless($isCaregiver, 403);
                $this->ensure($before === 'pending', 'Only a pending request may be declined.');
                $booking->status = 'declined';
            } elseif ($action === 'cancel') {
                $this->ensure(in_array($before, ['pending', 'scheduled', 'reschedule_requested']), 'This request can no longer be cancelled.');
                $booking->status = 'cancelled';
                if ($appointment) {
                    $appointment->status = 'cancelled';
                }
            } elseif ($action === 'start' || $action === 'complete') {
                abort_unless($isCaregiver, 403);
                $this->ensure($appointment !== null, 'A confirmed appointment is required.');
                $this->ensure($before === ($action === 'start' ? 'scheduled' : 'in_progress'), 'The requested status change is not allowed.');
                $this->ensure($appointment->starts_at <= now(), 'Care cannot start before the agreed time.');
                if ($action === 'start') {
                    $this->ensure($appointment->ends_at->isFuture(), 'This appointment has ended; arrange a new time.');
                }
                $appointment->status = $action === 'start' ? 'in_progress' : 'completed';
                $booking->status = $appointment->status;
                if ($action === 'complete') {
                    $appointment->completed_at = now();
                }
            } elseif ($action === 'reschedule') {
                $this->ensure($before === 'scheduled' && $appointment !== null, 'Only a scheduled appointment may be rescheduled.');
                $start = $this->scheduling->instant($data['starts_at']);
                $end = $this->scheduling->instant($data['ends_at']);
                $this->scheduling->assertSlot($caregiver, $booking->elderly_profile_id, $start, $end, $appointment->id);
                $appointment->fill(['proposed_start' => $start, 'proposed_end' => $end, 'proposed_by' => $actor->id]);
                $booking->status = 'reschedule_requested';
            } elseif (in_array($action, ['approve_reschedule', 'reject_reschedule'])) {
                $this->ensure($before === 'reschedule_requested' && $appointment !== null, 'There is no pending change to review.');
                abort_if($appointment->proposed_by === $actor->id && ! $actor->isAdmin(), 403, 'The other participant must review this change.');
                if ($action === 'approve_reschedule') {
                    $this->scheduling->assertSlot($caregiver, $booking->elderly_profile_id, CarbonImmutable::parse($appointment->proposed_start), CarbonImmutable::parse($appointment->proposed_end), $appointment->id);
                    $appointment->starts_at = $booking->starts_at = $appointment->proposed_start;
                    $appointment->ends_at = $booking->ends_at = $appointment->proposed_end;
                }
                $appointment->fill(['proposed_start' => null, 'proposed_end' => null, 'proposed_by' => null]);
                $booking->status = 'scheduled';
            } else {
                throw ValidationException::withMessages(['action' => 'Choose a valid status change.']);
            }

            if ($appointment) {
                if (! empty($data['reason'])) {
                    $appointment->change_reason = $data['reason'];
                }
                $appointment->save();
            }
            if (! empty($data['reason'])) {
                $booking->status_reason = $data['reason'];
            }
            $booking->save();
            Audit::record($actor, 'request.'.$action, $booking, ['from' => $before, 'to' => $booking->status, 'reason' => $data['reason'] ?? null]);
            CareUpdates::send([$booking->family, $caregiver->user], 'Care request update: '.str_replace('_', ' ', $booking->status), '/requests/'.$booking->id);

            return $booking;
        }, 5);
    }

    private function ensure(bool $condition, string $message): void
    {
        if (! $condition) {
            throw ValidationException::withMessages(['action' => $message]);
        }
    }
}
