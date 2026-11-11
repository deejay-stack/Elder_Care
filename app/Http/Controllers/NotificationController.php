<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Inertia\Inertia;

class NotificationController extends Controller
{
    public function index(Request $request)
    {
        return Inertia::render('notifications/index', ['notifications' => $request->user()->notifications()->latest()->paginate(20)]);
    }

    public function read(Request $request, ?string $id = null)
    {
        if ($id) {
            $notification = $request->user()->notifications()->findOrFail($id);
            $notification->read_at ? $notification->update(['read_at' => null]) : $notification->markAsRead();
        } else {
            $request->user()->unreadNotifications()->update(['read_at' => now()]);
        }

        return back()->with('success', 'Notification status updated.');
    }
}
