<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Care\ReviewRequest;
use App\Models\CaregiverProfile;
use App\Services\Audit;
use App\Services\CareUpdates;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class CaregiverReviewController extends Controller
{
    public function index(Request $request)
    {
        $status = $request->validate(['status' => 'nullable|in:pending,approved,rejected,suspended'])['status'] ?? null;

        return Inertia::render('admin/caregivers', ['caregivers' => CaregiverProfile::with('user:id,name,email,status')->when($status, fn ($q) => $q->where('review_status', $status))->latest()->paginate(20)
            ->through(fn ($p) => ['id' => $p->id, 'name' => $p->user?->name ?? 'Deactivated account', 'area' => $p->service_area, 'status' => $p->review_status, 'is_demo' => $p->is_demo]), 'filterStatus' => $status]);
    }

    public function show(CaregiverProfile $caregiver)
    {
        Gate::authorize('review', $caregiver);
        Audit::record(request()->user(), 'caregiver.review_opened', $caregiver);

        return Inertia::render('admin/review', ['profile' => $caregiver->load(['user:id,name,email,status', 'skills', 'services', 'availability', 'credentials', 'verifications.reviewer:id,name'])]);
    }

    public function update(ReviewRequest $request, CaregiverProfile $caregiver)
    {
        Gate::authorize('review', $caregiver);
        DB::transaction(function () use ($request, $caregiver) {
            $caregiver = CaregiverProfile::lockForUpdate()->findOrFail($caregiver->id);
            $decision = $request->validated('decision');
            if ($decision === 'approved' && (! $caregiver->biography || ! $caregiver->service_area || ! $caregiver->credentials()->exists() || ! $caregiver->services()->where('active', true)->exists() || ! $caregiver->skills()->exists() || ! $caregiver->availability()->exists() || ! $caregiver->user?->email_verified_at || $caregiver->user?->status !== 'active')) {
                throw ValidationException::withMessages(['decision' => 'A verified active account, complete profile, credentials, skills, offered services and availability are required.']);
            }
            $caregiver->update(['review_status' => $decision, 'verified_at' => $decision === 'approved' ? now() : null]);
            if ($decision === 'approved') {
                $caregiver->credentials()->update(['status' => 'approved']);
            } elseif ($decision === 'rejected') {
                $caregiver->credentials()->where('status', 'pending')->update(['status' => 'rejected']);
            }
            $review = $caregiver->verifications()->create(['reviewer_id' => $request->user()->id, 'decision' => $decision, 'notes' => $request->validated('notes')]);
            Audit::record($request->user(), 'caregiver.'.$decision, $review);
            CareUpdates::send([$caregiver->user], 'Caregiver application '.$decision, '/caregiver/profile');
        }, 5);

        return back()->with('success', 'Review decision saved.');
    }
}
