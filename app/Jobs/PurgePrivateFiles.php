<?php

namespace App\Jobs;

use Illuminate\Contracts\Queue\ShouldBeEncrypted;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Storage;
use RuntimeException;

class PurgePrivateFiles implements ShouldBeEncrypted, ShouldQueue
{
    use Queueable;

    public int $tries = 5;

    public array $backoff = [5, 30, 300, 1800];

    public function __construct(public array $paths) {}

    public function handle(): void
    {
        $disk = Storage::disk('local');
        foreach ($this->paths as $path) {
            if (! is_string($path) || ! preg_match('#^(credentials|avatars)/[a-zA-Z0-9._/-]+$#', $path) || str_contains($path, '..')) {
                throw new RuntimeException('Refusing an invalid private attachment deletion path.');
            }
            if ($disk->exists($path)) {
                $disk->delete($path);
            }
            if ($disk->exists($path)) {
                throw new RuntimeException('Private attachment deletion failed; retry required.');
            }
        }
    }
}
