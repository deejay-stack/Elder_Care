<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ServiceRequest;
use App\Services\Audit;
use App\Services\BookingService;
use App\Services\CareUpdates;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AssignmentController extends Controller
{
    public function __invoke(Request $request, ServiceRequest $serviceRequest, BookingService $service)
    {
        $data = $request->validate(['caregiver_profile_id' => 'required|integer|exists:caregiver_profiles,id', 'reason' => 'required|string|min:10|max:1000']);
        $replacement = DB::transaction(function () use ($request, $serviceRequest, $service, $data) {
            $booking = ServiceRequest::lockForUpdate()->findOrFail($serviceRequest->id);
            if (! in_array($booking->status, ['pending', 'scheduled', 'reschedule_requested']) || $booking->caregiver_profile_id === (int) $data['caregiver_profile_id']) {
                throw ValidationException::withMessages(['caregiver_profile_id' => 'Choose a different caregiver for a pending or scheduled request.']);
            }
            $service->transition($request->user(), $booking, ['action' => 'cancel', 'reason' => $data['reason']]);
            $new = $service->create($booking->family, [
                'caregiver_profile_id' => $data['caregiver_profile_id'], 'elderly_profile_id' => $booking->elderly_profile_id,
                'care_service_id' => $booking->care_service_id, 'requirements' => $booking->requirements,
                'starts_at' => $booking->starts_at->timezone('Asia/Manila')->format('Y-m-d\TH:i'),
                'ends_at' => $booking->ends_at->timezone('Asia/Manila')->format('Y-m-d\TH:i'),
                'submission_token' => (string) Str::uuid(),
            ], $request->user());
            Audit::record($request->user(), 'caregiver.reassigned', $new, ['previous_request_id' => $booking->id, 'reason' => $data['reason']]);
            CareUpdates::send([$booking->family], 'Replacement caregiver requested', '/requests/'.$new->id);

            return $new;
        }, 5);

        return redirect('/requests/'.$replacement->id)->with('success', 'Replacement requested. The new caregiver must review and accept it.');
    }
}
