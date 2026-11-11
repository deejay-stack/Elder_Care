<?php

namespace Tests\Feature\Care;

use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseMigrations;
use Illuminate\Foundation\Testing\RefreshDatabaseState;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class MigrationCompatibilityTest extends TestCase
{
    use DatabaseMigrations;

    public function test_care_migrations_can_rollback_and_reapply_with_user_indexes_intact(): void
    {
        $user = User::factory()->create();
        $this->assertTrue(Schema::hasIndex('users', 'users_role_index'));
        $this->assertTrue(Schema::hasIndex('users', 'users_status_index'));

        // All seven care migrations must unwind before their profile tables.
        $this->artisan('migrate:rollback', ['--step' => 7, '--force' => true])->assertSuccessful();
        $this->assertFalse(Schema::hasColumn('users', 'role'));
        $this->assertFalse(Schema::hasColumn('users', 'status'));
        $this->assertFalse(Schema::hasColumn('users', 'deleted_at'));
        $this->assertTrue(Schema::hasIndex('users', 'users_email_unique'));
        $this->assertDatabaseHas('users', ['id' => $user->id, 'email' => $user->email]);

        $this->artisan('migrate', ['--force' => true])->assertSuccessful();
        $this->assertTrue(Schema::hasIndex('users', 'users_role_index'));
        $this->assertTrue(Schema::hasIndex('users', 'users_status_index'));
        $this->assertTrue(Schema::hasIndex('users', 'users_email_unique'));
        $this->assertDatabaseHas('users', ['id' => $user->id, 'email' => $user->email, 'role' => 'family', 'status' => 'active']);
    }

    protected function tearDown(): void
    {
        parent::tearDown();
        RefreshDatabaseState::$migrated = false;
    }
}
