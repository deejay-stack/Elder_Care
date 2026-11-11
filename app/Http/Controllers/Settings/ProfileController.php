<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Http\Requests\Settings\ProfileDeleteRequest;
use App\Http\Requests\Settings\ProfileUpdateRequest;
use App\Models\ServiceRequest;
use App\Models\User;
use App\Services\Audit;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class ProfileController extends Controller
{
    /**
     * Show the user's profile settings page.
     */
    public function edit(Request $request): Response
    {
        return Inertia::render('settings/profile', [
            'mustVerifyEmail' => $request->user() instanceof MustVerifyEmail,
            'status' => $request->session()->get('status'),
        ]);
    }

    /**
     * Update the user's profile information.
     */
    public function update(ProfileUpdateRequest $request): RedirectResponse
    {
        $request->user()->fill($request->validated());

        if ($request->user()->isDirty('email')) {
            $request->user()->email_verified_at = null;
        }

        $request->user()->save();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Profile updated.')]);

        return to_route('profile.edit');
    }

    /**
     * Delete the user's profile.
     */
    public function destroy(ProfileDeleteRequest $request): RedirectResponse
    {
        $user = $request->user();
        DB::transaction(function () use ($user) {
            $admins = $user->isAdmin() ? User::where('role', 'admin')->orderBy('id')->lockForUpdate()->get() : collect();
            $user = User::lockForUpdate()->findOrFail($user->id);
            $hasCare = ServiceRequest::where(fn ($q) => $q->where('family_id', $user->id)->orWhereHas('caregiver', fn ($p) => $p->where('user_id', $user->id)))->whereIn('status', ['pending', 'scheduled', 'reschedule_requested', 'in_progress'])->exists();
            if ($hasCare || ($user->isAdmin() && $admins->where('status', 'active')->count() <= 1)) {
                throw ValidationException::withMessages(['password' => 'Resolve active care arrangements and preserve an active administrator before deactivating.']);
            }
            Audit::record($user, 'account.deactivated', $user);
            $user->delete();
        }, 5);

        Auth::logout();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect('/');
    }
}
