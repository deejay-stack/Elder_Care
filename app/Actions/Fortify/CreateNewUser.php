<?php

namespace App\Actions\Fortify;

use App\Concerns\PasswordValidationRules;
use App\Concerns\ProfileValidationRules;
use App\Models\PrivacyConsent;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Laravel\Fortify\Contracts\CreatesNewUsers;

class CreateNewUser implements CreatesNewUsers
{
    use PasswordValidationRules, ProfileValidationRules;

    /**
     * Validate and create a newly registered user.
     *
     * @param  array<string, string>  $input
     */
    public function create(array $input): User
    {
        Validator::make($input, [
            ...$this->profileRules(),
            'password' => $this->passwordRules(),
            'role' => ['sometimes', 'in:family,caregiver'],
            'privacy_accepted' => ['accepted'],
        ])->validate();

        return DB::transaction(function () use ($input) {
            $user = User::create([
                'name' => $input['name'],
                'email' => $input['email'],
                'password' => $input['password'],
            ]);
            $user->forceFill(['role' => $input['role'] ?? 'family'])->save();
            if ($user->role === 'caregiver') {
                $user->caregiverProfile()->create(['is_demo' => app()->environment(['local', 'testing']) && str_ends_with($input['email'], '.test')]);
            }
            PrivacyConsent::create(['user_id' => $user->id, 'purpose' => 'account_privacy_notice', 'notice_version' => '2026-11', 'accepted_at' => now()]);

            return $user;
        });
    }
}
