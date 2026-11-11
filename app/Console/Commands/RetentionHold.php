<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Services\Audit;
use Illuminate\Console\Command;

class RetentionHold extends Command
{
    protected $signature = 'care:retention-hold {userId} {--release}';

    protected $description = 'Place or release an operator-controlled retention hold on an account';

    public function handle(): int
    {
        $user = User::withTrashed()->findOrFail($this->argument('userId'));
        $reason = $this->ask('Administrative reason (omit unnecessary private information)');
        if (strlen((string) $reason) < 10) {
            $this->error('A clear reason of at least 10 characters is required.');

            return self::FAILURE;
        }
        $user->forceFill(['privacy_hold' => ! $this->option('release')])->save();
        Audit::record(null, 'retention.hold_changed', $user, ['hold' => $user->privacy_hold, 'reason' => $reason]);
        $this->info('Retention hold updated.');

        return self::SUCCESS;
    }
}
