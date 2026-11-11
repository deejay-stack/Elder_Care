<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class EnsureActiveAccount
{
    public function handle(Request $request, Closure $next)
    {
        if ($request->user() && $request->user()->status !== 'active') {
            Auth::logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();
            abort(403, 'This account is inactive. Contact the platform administrator.');
        }

        if ($request->user()?->isAdmin() && app()->isProduction() && ! $request->user()->two_factor_confirmed_at
            && ! $request->is('settings*', 'user/*', 'confirm-password', 'logout', 'two-factor-challenge', 'login', 'email/*')) {
            return redirect('/settings/security')->with('warning', 'Configure two-factor authentication to use administrative privileges.');
        }

        return $next($request);
    }
}
