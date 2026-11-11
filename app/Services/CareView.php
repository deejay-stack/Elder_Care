<?php

namespace App\Services;

use App\Models\Appointment;
use App\Models\ServiceRequest;
use App\Models\User;
use Illuminate\Support\Facades\Gate;

class CareView
{
    public function request(ServiceRequest $booking, User $viewer): array
    {
        $booking->loadMissing(['caregiver.user', 'elderly', 'family', 'service', 'appointment', 'conversation']);

        return [
            'id' => $booking->id, 'status' => $booking->status,
            'caregiver_name' => $booking->caregiver->user?->name ?? 'Inactive caregiver',
            'caregiver_user_id' => $booking->caregiver->user_id,
            'family_name' => $booking->family?->name ?? 'Inactive family', 'family_id' => $booking->family_id,
            'elderly_name' => Gate::forUser($viewer)->allows('view', $booking->elderly) ? $booking->elderly->full_name : 'Care recipient',
            'elderly_id' => $booking->elderly_profile_id,
            'service' => $booking->service->name, 'requirements' => $booking->requirements,
            'status_reason' => $booking->status_reason,
            'starts_at' => $booking->starts_at->toISOString(), 'ends_at' => $booking->ends_at->toISOString(),
            'appointment_id' => $booking->appointment?->id, 'conversation_id' => $booking->conversation?->id,
            'can_message' => $booking->conversation && Gate::forUser($viewer)->allows('view', $booking->conversation),
        ];
    }

    public function appointment(Appointment $appointment, User $viewer): array
    {
        $appointment->request->setRelation('appointment', $appointment);

        return [
            ...$this->request($appointment->request, $viewer),
            'appointment_id' => $appointment->id, 'appointment_status' => $appointment->status,
            'starts_at' => $appointment->starts_at->toISOString(), 'ends_at' => $appointment->ends_at->toISOString(),
            'proposed_start' => $appointment->proposed_start?->toISOString(),
            'proposed_end' => $appointment->proposed_end?->toISOString(), 'proposed_by' => $appointment->proposed_by,
            'change_reason' => $appointment->change_reason,
            'can_record' => Gate::forUser($viewer)->allows('record', $appointment),
        ];
    }
}
