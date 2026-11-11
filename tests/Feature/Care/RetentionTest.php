<?php

namespace Tests\Feature\Care;

use App\Models\User;
use Database\Seeders\CatalogSeeder;
use Illuminate\Foundation\Testing\DatabaseMigrations;
use Illuminate\Foundation\Testing\RefreshDatabaseState;
use Illuminate\Support\Facades\Storage;
use Tests\Support\CareFixtures;
use Tests\TestCase;

class RetentionTest extends TestCase
{
    use CareFixtures, DatabaseMigrations;

    protected function tearDown(): void
    {
        parent::tearDown();
        RefreshDatabaseState::$migrated = false;
    }

    public function test_retention_requires_an_approved_policy_and_dry_run_changes_nothing(): void
    {
        $user = User::factory()->create();
        $user->delete();
        $this->artisan('care:retention')->assertFailed();
        config(['care.retention_policy_approved' => true, 'care.account_retention_days' => 30]);
        $user->forceFill(['deleted_at' => now()->subDays(60)])->save();
        $this->artisan('care:retention')->expectsOutput('Eligible deactivated accounts: 1')->assertSuccessful();
        $this->assertNull($user->fresh()->anonymized_at);
    }

    public function test_approved_retention_removes_identity_and_private_files_but_honors_holds(): void
    {
        $this->seed(CatalogSeeder::class);
        Storage::fake('local');
        config(['care.retention_policy_approved' => true, 'care.account_retention_days' => 30, 'queue.default' => 'sync']);
        $profile = $this->caregiver();
        $user = $profile->user;
        $held = User::factory()->create();
        foreach ([$user, $held] as $account) {
            $account->delete();
            $account->forceFill(['deleted_at' => now()->subDays(60)])->save();
        }
        $held->forceFill(['privacy_hold' => true])->save();
        Storage::disk('local')->put('credentials/synthetic.pdf', 'Synthetic credential');
        $this->artisan('care:retention --execute')->assertSuccessful();
        $this->assertNotNull($user->fresh()->anonymized_at);
        $this->assertStringEndsWith('@deleted.invalid', $user->fresh()->email);
        $this->assertNull($held->fresh()->anonymized_at);
        Storage::disk('local')->assertMissing('credentials/synthetic.pdf');
        $this->assertSame('', $profile->credentials()->first()->file_path);
        $this->assertDatabaseHas('audit_logs', ['action' => 'retention.account_anonymized', 'subject_id' => $user->id]);
    }
}
