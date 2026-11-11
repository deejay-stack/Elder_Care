<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

class RequireRole
{
    public function handle(Request $request, Closure $next, string $role)
    {
        abort_unless($request->user()?->role === $role, 403);
        if ($role === 'admin' && app()->isProduction() && ! $request->user()->two_factor_confirmed_at) {
            return redirect('/settings/security')->with('warning', 'Set up two-factor authentication before using administration.');
        }

        return $next($request);
    }
}
