<?php

namespace App\Http\Controllers;

use App\Models\CaregiverProfile;
use App\Models\CareService;
use App\Models\Skill;
use App\Services\CaregiverDirectory;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;

class DirectoryController extends Controller
{
    public function index(Request $request, CaregiverDirectory $directory)
    {
        $filters = $request->validate([
            'q' => 'nullable|string|max:100', 'area' => 'nullable|string|max:120',
            'experience' => 'nullable|integer|between:0,80', 'skill' => 'nullable|integer',
            'service' => 'nullable|integer', 'qualification' => 'nullable|string|max:150',
            'date' => 'nullable|date_format:Y-m-d|after_or_equal:today',
            'from' => 'required_with:date|nullable|date_format:H:i',
            'to' => 'required_with:date|nullable|date_format:H:i|after:from',
        ]);

        return Inertia::render('caregivers/index', [
            'caregivers' => $directory->query($filters)->orderBy('id')->paginate(12)->withQueryString()->through(fn ($profile) => $directory->card($profile)),
            'filters' => $filters, 'skills' => Skill::where('active', true)->get(['id', 'name']),
            'services' => CareService::where('active', true)->get(['id', 'name']),
        ]);
    }

    public function show(CaregiverProfile $caregiver, CaregiverDirectory $directory)
    {
        abort_unless(CaregiverProfile::eligible()->whereKey($caregiver->id)->exists(), 404);
        $caregiver->load(['user', 'skills', 'services', 'credentials', 'availability']);

        return Inertia::render('caregivers/show', [
            'caregiver' => $directory->card($caregiver),
            'unavailableDates' => $caregiver->unavailableDates()->where('date', '>=', now()->toDateString())->pluck('date'),
            'busy' => $caregiver->appointments()->whereIn('status', ['scheduled', 'in_progress'])->where('ends_at', '>=', now())->where('starts_at', '<', now()->addMonths(3))->get(['starts_at', 'ends_at']),
        ]);
    }

    public function photo(Request $request, CaregiverProfile $caregiver)
    {
        abort_unless(CaregiverProfile::eligible()->whereKey($caregiver->id)->exists()
            || $request->user()?->isAdmin() || ($request->user() && Gate::allows('update', $caregiver)), 404);
        abort_unless($caregiver->photo_path && Storage::disk('local')->exists($caregiver->photo_path), 404);

        return Storage::disk('local')->response($caregiver->photo_path, null, ['X-Content-Type-Options' => 'nosniff', 'Cache-Control' => 'private, max-age=300']);
    }
}
