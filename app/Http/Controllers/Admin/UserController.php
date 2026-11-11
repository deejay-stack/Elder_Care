<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\Audit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class UserController extends Controller
{
    public function index(Request $request)
    {
        $filters = $request->validate(['q' => 'nullable|string|max:150', 'role' => 'nullable|in:family,caregiver,admin']);

        return Inertia::render('admin/users', ['users' => User::query()->when($filters['q'] ?? null, fn ($q, $text) => $q->where(fn ($q) => $q->where('name', 'like', '%'.$text.'%')->orWhere('email', 'like', '%'.$text.'%')))->when($filters['role'] ?? null, fn ($q, $role) => $q->where('role', $role))->orderBy('id')->paginate(20)->withQueryString()->through(fn ($u) => $u->only(['id', 'name', 'email', 'role', 'status'])), 'filters' => $filters]);
    }

    public function update(Request $request, User $user)
    {
        $data = $request->validate(['status' => 'required|in:active,suspended,inactive', 'reason' => 'required|string|min:10|max:500']);
        DB::transaction(function () use ($request, $user, $data) {
            // Serialize status changes to protect the final active administrator.
            $administrators = User::where('role', 'admin')->orderBy('id')->lockForUpdate()->get();
            $user = User::lockForUpdate()->findOrFail($user->id);
            if ($user->id === $request->user()->id || ($user->isAdmin() && $data['status'] !== 'active' && $administrators->where('status', 'active')->count() <= 1)) {
                throw ValidationException::withMessages(['status' => 'Keep your own account and at least one administrator active.']);
            }
            $user->forceFill(['status' => $data['status']])->save();
            $user->notifications()->create(['id' => (string) Str::uuid(), 'type' => 'account_status', 'data' => ['title' => 'Account status changed: '.$data['status'], 'url' => '/dashboard']]);
            Audit::record($request->user(), 'account.status_changed', $user, ['status' => $data['status'], 'reason' => $data['reason']]);
        }, 5);

        return back()->with('success', 'Account status updated.');
    }
}
