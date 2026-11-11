<?php

namespace App\Events;

use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Contracts\Events\ShouldDispatchAfterCommit;

class CareUpdated implements ShouldBroadcast, ShouldDispatchAfterCommit
{
    public int $tries = 5;

    public array $backoff = [1, 5, 15, 30];

    public function __construct(public string $kind, public int $id) {}

    public function broadcastOn(): array
    {
        return [new PrivateChannel($this->kind.'.'.$this->id)];
    }

    public function broadcastAs(): string
    {
        return 'care.updated';
    }

    public function broadcastWith(): array
    {
        // Fetch sensitive content through session-authorized HTTP endpoints.
        return ['id' => $this->id];
    }
}
