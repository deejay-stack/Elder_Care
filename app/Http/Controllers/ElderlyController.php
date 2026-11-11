<?php

namespace App\Http\Controllers;

use App\Http\Requests\Care\ElderlyProfileRequest;
use App\Models\CareService;
use App\Models\ElderlyProfile;
use App\Models\PrivacyConsent;
use App\Models\User;
use App\Services\Audit;
use App\Services\CareScope;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class ElderlyController extends Controller
{
    public function index(Request $request)
    {
        return Inertia::render('elderly/index', [
            'profiles' => CareScope::elderly($request->user())->latest()->paginate(12)->through(fn ($p) => ['id' => $p->id, 'full_name' => $p->full_name, 'date_of_birth' => $p->date_of_birth->format('Y-m-d'), 'archived' => (bool) $p->archived_at]),
            'canCreate' => Gate::allows('create', ElderlyProfile::class),
        ]);
    }

    public function create()
    {
        Gate::authorize('create', ElderlyProfile::class);

        return Inertia::render('elderly/form', ['profile' => null, 'services' => CareService::where('active', true)->get(['id', 'name'])]);
    }

    public function store(ElderlyProfileRequest $request)
    {
        Gate::authorize('create', ElderlyProfile::class);
        $profile = DB::transaction(function () use ($request) {
            $data = $request->safe()->except(['care_needs', 'permission_confirmed']);
            $profile = ElderlyProfile::create([...$data, 'family_id' => $request->user()->id]);
            $profile->needs()->sync($request->validated('care_needs'));
            PrivacyConsent::create(['user_id' => $request->user()->id, 'elderly_profile_id' => $profile->id, 'purpose' => 'authorized_family_care_coordination', 'notice_version' => '2026-11', 'accepted_at' => now()]);
            Audit::record($request->user(), 'elderly.created', $profile);

            return $profile;
        });

        return redirect('/elderly/'.$profile->id)->with('success', 'Elderly profile saved.');
    }

    public function show(ElderlyProfile $elderly)
    {
        Gate::authorize('view', $elderly);
        Audit::record(request()->user(), 'elderly.viewed', $elderly);

        return Inertia::render('elderly/show', [
            'profile' => $elderly->load('needs')->only(['id', 'full_name', 'date_of_birth', 'address', 'emergency_contact', 'care_instructions', 'archived_at', 'needs']),
            'canEdit' => Gate::allows('update', $elderly),
            'canShare' => $elderly->family_id === request()->user()->id || request()->user()->isAdmin(),
            'access' => Gate::allows('update', $elderly) ? $elderly->authorizedFamilies()->get(['users.id', 'name', 'email'])->map(fn ($u) => ['id' => $u->id, 'name' => $u->name, 'permission' => $u->pivot->permission]) : [],
        ]);
    }

    public function edit(ElderlyProfile $elderly)
    {
        Gate::authorize('update', $elderly);

        return Inertia::render('elderly/form', ['profile' => [...$elderly->only(['id', 'full_name', 'address', 'emergency_contact', 'care_instructions']), 'date_of_birth' => $elderly->date_of_birth->format('Y-m-d'), 'care_needs' => $elderly->needs()->pluck('care_services.id')], 'services' => CareService::where('active', true)->get(['id', 'name'])]);
    }

    public function update(ElderlyProfileRequest $request, ElderlyProfile $elderly)
    {
        Gate::authorize('update', $elderly);
        DB::transaction(function () use ($request, $elderly) {
            $elderly->update($request->safe()->except(['care_needs', 'permission_confirmed']));
            $elderly->needs()->sync($request->validated('care_needs'));
            Audit::record($request->user(), 'elderly.updated', $elderly);
        });

        return redirect('/elderly/'.$elderly->id)->with('success', 'Elderly profile updated.');
    }

    public function archive(Request $request, ElderlyProfile $elderly)
    {
        Gate::authorize('update', $elderly);
        DB::transaction(function () use ($request, $elderly) {
            $elderly = ElderlyProfile::lockForUpdate()->findOrFail($elderly->id);
            if (! $elderly->archived_at && $elderly->appointments()->whereIn('status', ['scheduled', 'in_progress'])->exists()) {
                throw ValidationException::withMessages(['archive' => 'Resolve active appointments before archiving this profile.']);
            }
            $elderly->update(['archived_at' => $elderly->archived_at ? null : now()]);
            Audit::record($request->user(), 'elderly.archive_changed', $elderly);
        });

        return back()->with('success', 'Profile archive status updated.');
    }

    public function access(Request $request, ElderlyProfile $elderly)
    {
        abort_unless($elderly->family_id === $request->user()->id || $request->user()->isAdmin(), 403);
        $data = $request->validate(['email' => 'required|email', 'permission' => 'required|in:view,edit,revoke']);
        $family = User::where('email', strtolower($data['email']))->where('role', 'family')->where('status', 'active')->whereNotNull('email_verified_at')->first();
        if (! $family || $family->id === $elderly->family_id) {
            throw ValidationException::withMessages(['email' => 'Choose a different verified family account.']);
        }
        DB::transaction(function () use ($request, $elderly, $family, $data) {
            if ($data['permission'] === 'revoke') {
                $elderly->authorizedFamilies()->detach($family->id);
            } else {
                $elderly->authorizedFamilies()->syncWithoutDetaching([$family->id => ['permission' => $data['permission']]]);
            }
            Audit::record($request->user(), 'elderly.access_changed', $elderly, ['user_id' => $family->id, 'permission' => $data['permission']]);
        });

        return back()->with('success', 'Family access updated.');
    }
}
