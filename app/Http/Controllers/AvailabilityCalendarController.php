<?php

namespace App\Http\Controllers;

use App\Models\CaregiverProfile;
use App\Models\ElderlyProfile;
use App\Services\Scheduling;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

class AvailabilityCalendarController extends Controller
{
    public function __invoke(Request $request, CaregiverProfile $caregiver, Scheduling $scheduling)
    {
        abort_unless($request->user()->role === 'family', 403);
        abort_unless(CaregiverProfile::eligible()->whereKey($caregiver->id)->exists(), 404);
        $data = $request->validate(['month' => 'required|date_format:Y-m', 'duration' => ['nullable', 'integer', Rule::in([30, 60, 90, 120, 180, 240])], 'elderly_id' => 'nullable|integer|exists:elderly_profiles,id']);
        $elderly = isset($data['elderly_id']) ? ElderlyProfile::findOrFail($data['elderly_id']) : null;
        if ($elderly) {
            Gate::authorize('update', $elderly);
        }

        return response()->json($scheduling->calendar($caregiver, $data['month'], $data['duration'] ?? 60, $elderly?->id))->header('Cache-Control', 'private, no-store');
    }
}
