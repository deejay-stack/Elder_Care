<?php

namespace App\Services;

use App\Events\CareUpdated;
use App\Models\User;
use App\Notifications\CareNotice;

class CareUpdates
{
    public static function send(iterable $users, string $title, string $url): void
    {
        foreach (collect($users)->filter()->unique('id') as $user) {
            if ($user instanceof User) {
                $user->notify(new CareNotice($title, $url));
                event(new CareUpdated('account', $user->id));
            }
        }
    }
}
