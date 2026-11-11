<?php

use App\Models\Conversation;
use App\Models\User;
use Illuminate\Support\Facades\Broadcast;
use Illuminate\Support\Facades\Gate;

Broadcast::channel('account.{id}', fn (User $user, string $id) => (string) $user->id === $id && $user->status === 'active' && $user->hasVerifiedEmail());
Broadcast::channel('conversation.{id}', function (User $user, string $id) {
    if (! ctype_digit($id) || strlen($id) > 20) {
        return false;
    }
    $conversation = Conversation::find($id);

    return $user->status === 'active' && $user->hasVerifiedEmail() && $conversation && Gate::forUser($user)->allows('view', $conversation);
});
