<?php

namespace App\Http\Controllers;

use App\Http\Requests\Care\AvailabilityRequest;
use App\Http\Requests\Care\CaregiverProfileRequest;
use App\Http\Requests\Care\CredentialRequest;
use App\Models\CaregiverCredential;
use App\Models\CaregiverProfile;
use App\Models\CareService;
use App\Models\ServiceRequest;
use App\Models\Skill;
use App\Models\User;
use App\Services\Audit;
use App\Services\CareUpdates;
use App\Services\Scheduling;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class CaregiverController extends Controller
{
    public function edit(Request $request)
    {
        $profile = $request->user()->caregiverProfile()->firstOrCreate([]);
        Gate::authorize('update', $profile);

        return Inertia::render('caregiver/profile', [
            'profile' => [...$profile->only(['id', 'biography', 'service_area', 'years_experience', 'review_status']), 'skills' => $profile->skills()->pluck('skills.id'), 'services' => $profile->services()->pluck('care_services.id')],
            'credentials' => $profile->credentials()->latest()->get(), 'lastReview' => $profile->verifications()->latest()->first()?->only(['decision', 'notes', 'created_at']),
            'skills' => Skill::where('active', true)->get(['id', 'name']), 'services' => CareService::where('active', true)->get(['id', 'name']),
        ]);
    }

    public function update(CaregiverProfileRequest $request)
    {
        $profile = $request->user()->caregiverProfile;
        Gate::authorize('update', $profile);
        $photo = null;
        if ($request->hasFile('photo')) {
            $image = imagecreatefromstring($request->file('photo')->getContent());
            ob_start();
            imagejpeg($image, null, 85);
            $bytes = ob_get_clean();
            imagedestroy($image);
            $photo = 'avatars/'.Str::uuid().'.jpg';
            Storage::disk('local')->put($photo, $bytes);
        }
        try {
            DB::transaction(function () use ($request, $profile, $photo) {
                $profile = CaregiverProfile::lockForUpdate()->findOrFail($profile->id);
                $profile->fill($request->safe()->except(['skills', 'services', 'photo']));
                if ($photo) {
                    $profile->photo_path = $photo;
                }
                $profile->review_status = 'pending';
                $profile->verified_at = null;
                $profile->save();
                $profile->skills()->sync($request->validated('skills'));
                $profile->services()->sync($request->validated('services'));
                Audit::record($request->user(), 'caregiver.profile_updated', $profile);
            });
        } catch (\Throwable $error) {
            if ($photo) {
                Storage::disk('local')->delete($photo);
            }
            throw $error;
        }

        return back()->with('success', 'Profile saved for administrative review.');
    }

    public function credential(CredentialRequest $request)
    {
        $profile = $request->user()->caregiverProfile;
        Gate::authorize('update', $profile);
        $file = $request->file('document');
        $path = $file->store('credentials', 'local');
        if (! $path) {
            throw ValidationException::withMessages(['document' => 'The private document could not be saved. Please try again.']);
        }
        try {
            DB::transaction(function () use ($request, $profile, $file, $path) {
                $profile = CaregiverProfile::lockForUpdate()->findOrFail($profile->id);
                $credential = $profile->credentials()->create([
                    'title' => $request->validated('title'), 'issuer' => $request->validated('issuer'),
                    'file_path' => $path, 'original_name' => Str::limit(preg_replace('/[\x00-\x1F\x7F]/u', '_', basename(str_replace('\\', '/', $file->getClientOriginalName()))), 180, ''),
                    'mime_type' => $file->getMimeType(), 'size' => $file->getSize(),
                ]);
                $profile->update(['review_status' => 'pending', 'verified_at' => null]);
                Audit::record($request->user(), 'credential.submitted', $credential);
                CareUpdates::send(User::where('role', 'admin')->where('status', 'active')->get(), 'Credential awaiting review', '/admin/caregivers/'.$profile->id);
            });
        } catch (\Throwable $error) {
            Storage::disk('local')->delete($path);
            throw $error;
        }

        return back()->with('success', 'Credential uploaded privately for review.');
    }

    public function download(Request $request, CaregiverCredential $credential)
    {
        abort_unless($request->user()->isAdmin() || $credential->profile->user_id === $request->user()->id, 403);
        abort_unless(Storage::disk('local')->exists($credential->file_path), 404);
        Audit::record($request->user(), 'credential.downloaded', $credential);

        return Storage::disk('local')->download($credential->file_path, $credential->original_name, ['X-Content-Type-Options' => 'nosniff', 'Cache-Control' => 'private, no-store']);
    }

    public function updateCredential(Request $request, CaregiverCredential $credential)
    {
        Gate::authorize('update', $credential->profile);
        $data = $request->validate(['title' => 'required|string|min:2|max:150', 'issuer' => 'required|string|min:2|max:150']);
        DB::transaction(function () use ($request, $credential, $data) {
            $profile = CaregiverProfile::lockForUpdate()->findOrFail($credential->caregiver_profile_id);
            $credential = CaregiverCredential::lockForUpdate()->findOrFail($credential->id);
            $before = $credential->only(['title', 'issuer', 'status']);
            $credential->update([...$data, 'status' => 'pending']);
            $profile->update(['review_status' => 'pending', 'verified_at' => null]);
            Audit::record($request->user(), 'credential.updated', $credential, ['previous' => $before]);
            CareUpdates::send(User::where('role', 'admin')->where('status', 'active')->get(), 'Updated qualification awaiting review', '/admin/caregivers/'.$profile->id);
        }, 5);

        return back()->with('success', 'Qualification updated for re-verification. Submit a new document if its supporting evidence has changed.');
    }

    public function availability(Request $request)
    {
        $profile = $request->user()->caregiverProfile;
        Gate::authorize('update', $profile);

        return Inertia::render('caregiver/availability', ['days' => $profile->availability()->get(['weekday', 'starts_at', 'ends_at']), 'unavailableDates' => $profile->unavailableDates()->orderBy('date')->pluck('date')]);
    }

    public function saveAvailability(AvailabilityRequest $request, Scheduling $scheduling)
    {
        $profile = $request->user()->caregiverProfile;
        Gate::authorize('update', $profile);
        DB::transaction(function () use ($request, $profile, $scheduling) {
            $profile = CaregiverProfile::lockForUpdate()->findOrFail($profile->id);
            $profile->availability()->delete();
            $profile->unavailableDates()->delete();
            $profile->availability()->createMany($request->validated('days'));
            $profile->unavailableDates()->createMany(array_map(fn ($date) => ['date' => $date], $request->validated('unavailable_dates')));
            foreach ($profile->appointments()->where('status', 'scheduled')->where('ends_at', '>=', now())->get() as $appointment) {
                $scheduling->assertHours($profile, CarbonImmutable::parse($appointment->starts_at), CarbonImmutable::parse($appointment->ends_at));
            }
            $families = ServiceRequest::where('caregiver_profile_id', $profile->id)->whereIn('status', ['pending', 'scheduled', 'reschedule_requested'])->with('family')->get()->pluck('family');
            CareUpdates::send($families, 'Caregiver availability updated', '/appointments');
            Audit::record($request->user(), 'availability.updated', $profile);
        }, 5);

        return back()->with('success', 'Availability saved in Philippine time.');
    }
}
