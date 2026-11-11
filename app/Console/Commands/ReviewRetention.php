<?php

namespace App\Console\Commands;

use App\Jobs\PurgePrivateFiles;
use App\Models\CaregiverProfile;
use App\Models\User;
use App\Services\Audit;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class ReviewRetention extends Command
{
    protected $signature = 'care:retention {--execute : Apply the approved account-identity and read-notification retention policy}';

    protected $description = 'Preview eligible deactivated-account anonymization and attachment deletion; dry-run by default';

    public function handle(): int
    {
        $days = config('care.account_retention_days');
        if (! config('care.retention_policy_approved') || $days < 1) {
            $this->error('An approved retention policy and positive CARE_ACCOUNT_RETENTION_DAYS are required. No data changed.');

            return self::FAILURE;
        }
        $cutoff = now()->subDays($days);
        $query = User::onlyTrashed()->where('deleted_at', '<', $cutoff)->where('privacy_hold', false)->whereNull('anonymized_at');
        $this->info('Eligible deactivated accounts: '.$query->count());
        if (! $this->option('execute')) {
            $this->info('Dry run. Review legal holds and the approved policy before using --execute.');

            return self::SUCCESS;
        }
        $count = 0;
        $query->orderBy('id')->chunkById(100, function ($users) use (&$count, $cutoff) {
            foreach ($users as $candidate) {
                DB::transaction(function () use ($candidate, $cutoff, &$count) {
                    $user = User::withTrashed()->lockForUpdate()->findOrFail($candidate->id);
                    if (! $user->trashed() || $user->privacy_hold || $user->anonymized_at || $user->deleted_at >= $cutoff) {
                        return;
                    }
                    $profile = CaregiverProfile::where('user_id', $user->id)->lockForUpdate()->first();
                    $paths = [];
                    if ($profile) {
                        $paths = $profile->credentials()->pluck('file_path')->filter()->all();
                        if ($profile->photo_path) {
                            $paths[] = $profile->photo_path;
                        }
                        $profile->credentials()->update(['title' => 'Removed under approved retention policy', 'issuer' => 'Removed', 'file_path' => '', 'original_name' => '', 'size' => 0, 'status' => 'redacted']);
                        $profile->update(['biography' => null, 'service_area' => null, 'photo_path' => null, 'review_status' => 'suspended', 'verified_at' => null]);
                    }
                    DB::table('password_reset_tokens')->where('email', $user->email)->delete();
                    $user->forceFill(['name' => 'Deactivated account #'.$user->id, 'email' => 'removed-'.$user->id.'-'.Str::random(16).'@deleted.invalid', 'password' => Str::random(64), 'two_factor_secret' => null, 'two_factor_recovery_codes' => null, 'two_factor_confirmed_at' => null, 'remember_token' => null, 'anonymized_at' => now()])->save();
                    $user->passkeys()->delete();
                    DB::table('sessions')->where('user_id', $user->id)->delete();
                    Audit::record(null, 'retention.account_anonymized', $user);
                    if ($paths) {
                        PurgePrivateFiles::dispatch($paths)->afterCommit();
                    }
                    $count++;
                }, 5);
            }
        });
        $notificationDays = config('care.notification_retention_days');
        if ($notificationDays > 0) {
            DB::table('notifications')->whereNotNull('read_at')->where('created_at', '<', now()->subDays($notificationDays))
                ->whereNotIn('notifiable_id', User::withTrashed()->where('privacy_hold', true)->select('id'))->delete();
        }
        $this->info('Anonymized accounts: '.$count.'. Historical care records require a separate authorized retention review.');

        return self::SUCCESS;
    }
}
