<?php

namespace App\Services;

use App\Models\Conversation;
use App\Models\Message;
use App\Models\User;

class MessageInbox
{
    public static function unreadCount(User $user): int
    {
        return Message::join('conversation_participants as cp', 'cp.conversation_id', '=', 'messages.conversation_id')
            ->where('cp.user_id', $user->id)->where('messages.user_id', '!=', $user->id)
            ->whereColumn('messages.id', '>', 'cp.last_read_message_id')->count();
    }

    public static function conversations(User $user)
    {
        return Conversation::whereHas('participants', fn ($q) => $q->where('users.id', $user->id))
            ->with(['participants:id,name', 'request.service'])
            ->withCount(['messages as unread_count' => fn ($q) => $q->where('user_id', '!=', $user->id)
                ->whereRaw('messages.id > (SELECT last_read_message_id FROM conversation_participants cp WHERE cp.conversation_id = messages.conversation_id AND cp.user_id = ?)', [$user->id])]);
    }
}
