<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Services\Audit;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rules\Password;

class ProvisionAdministrator extends Command
{
    protected $signature = 'care:admin';

    protected $description = 'Provision an administrator through the trusted server console';

    public function handle(): int
    {
        $input = ['name' => $this->ask('Administrator name'), 'email' => strtolower((string) $this->ask('Administrator email')), 'password' => $this->secret('Administrator password')];
        $validator = Validator::make($input, ['name' => 'required|string|max:150', 'email' => 'required|email|unique:users,email', 'password' => ['required', Password::min(12)->mixedCase()->numbers()->symbols()]]);
        if ($validator->fails()) {
            foreach ($validator->errors()->all() as $error) {
                $this->error($error);
            }

            return self::FAILURE;
        }
        DB::transaction(function () use ($input) {
            $user = User::create($input);
            $user->forceFill(['role' => 'admin', 'email_verified_at' => now()])->save();
            Audit::record(null, 'administrator.provisioned', $user, ['source' => 'trusted_console']);
        });
        $this->info('Administrator created. Configure two-factor authentication in Account settings.');

        return self::SUCCESS;
    }
}
