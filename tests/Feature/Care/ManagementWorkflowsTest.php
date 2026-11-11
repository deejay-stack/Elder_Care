<?php

namespace Tests\Feature\Care;

use App\Models\AuditLog;
use App\Models\CareService;
use App\Models\ServiceRequest;
use App\Models\Skill;
use App\Models\User;
use App\Services\BookingService;
use Database\Seeders\CatalogSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Support\CareFixtures;
use Tests\TestCase;

class ManagementWorkflowsTest extends TestCase
{
    use CareFixtures, RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(CatalogSeeder::class);
        Storage::fake('local');
    }

    public function test_professional_profile_updates_are_owned_and_trigger_reverification(): void
    {
        $caregiver = $this->caregiver();
        $other = $this->caregiver();
        $data = ['biography' => 'Updated synthetic nonmedical care experience and professional introduction.', 'service_area' => 'Buenavista', 'years_experience' => 6, 'skills' => Skill::pluck('id')->all(), 'services' => CareService::pluck('id')->all(), 'user_id' => $other->user_id, 'review_status' => 'approved', 'photo' => UploadedFile::fake()->image('portrait.png', 100, 100)];
        $this->actingAs($caregiver->user)->post('/caregiver/profile', $data)->assertSessionHasNoErrors();
        $this->assertSame($data['biography'], $caregiver->fresh()->biography);
        $this->assertSame('pending', $caregiver->fresh()->review_status);
        $this->assertNotSame($data['biography'], $other->fresh()->biography);
        $this->get('/caregivers/'.$caregiver->id.'/photo')->assertOk()->assertHeader('content-type', 'image/jpeg');
        $this->assertStringEndsWith('.jpg', $caregiver->fresh()->photo_path);
    }

    public function test_qualification_changes_require_reverification_and_cannot_target_another_owner(): void
    {
        $caregiver = $this->caregiver();
        $other = $this->caregiver();
        $credential = $caregiver->credentials()->first();
        $this->actingAs($other->user)->patch('/caregiver/credentials/'.$credential->id, ['title' => 'Unauthorized change', 'issuer' => 'Synthetic issuer'])->assertForbidden();
        $this->actingAs($caregiver->user)->patch('/caregiver/credentials/'.$credential->id, ['title' => 'Updated synthetic qualification', 'issuer' => 'Updated synthetic issuer'])->assertSessionHasNoErrors();
        $this->assertSame('Updated synthetic qualification', $credential->fresh()->title);
        $this->assertSame('pending', $credential->fresh()->status);
        $this->assertSame('pending', $caregiver->fresh()->review_status);
    }

    public function test_credentials_reject_oversized_and_disguised_uploads(): void
    {
        $caregiver = $this->caregiver();
        $base = ['title' => 'Synthetic document', 'issuer' => 'Synthetic issuer'];
        $this->actingAs($caregiver->user)->post('/caregiver/credentials', [...$base, 'document' => UploadedFile::fake()->create('large.pdf', 5121, 'application/pdf')])->assertSessionHasErrors('document');
        $this->post('/caregiver/credentials', [...$base, 'document' => UploadedFile::fake()->image('disguised.php')])->assertSessionHasErrors('document');
    }

    public function test_availability_changes_preserve_confirmed_bookings_and_rollback_conflicts(): void
    {
        $family = $this->family();
        $caregiver = $this->caregiver();
        $elderly = $this->elderly($family);
        $booking = $this->requestFixture($family, $caregiver, $elderly);
        app(BookingService::class)->transition($caregiver->user, $booking, ['action' => 'accept']);
        $this->actingAs($caregiver->user)->put('/caregiver/availability', ['days' => [], 'unavailable_dates' => []])->assertSessionHasErrors('starts_at');
        $this->assertSame(7, $caregiver->availability()->count());
        $days = array_map(fn ($day) => ['weekday' => $day, 'starts_at' => '09:00', 'ends_at' => '17:00'], range(0, 6));
        $this->put('/caregiver/availability', ['days' => $days, 'unavailable_dates' => []])->assertSessionHasNoErrors();
        $this->assertSame('09:00:00', $caregiver->availability()->first()->starts_at);
        $date = substr($this->bookingData($caregiver, $elderly)['starts_at'], 0, 10);
        $this->get('/caregivers?date='.$date.'&from=10:00&to=11:00')->assertInertia(fn (Assert $p) => $p->has('caregivers.data', 0));
        $this->get('/caregivers?date='.$date.'&from=11:00&to=12:00')->assertInertia(fn (Assert $p) => $p->has('caregivers.data', 1));
    }

    public function test_same_elderly_person_cannot_have_overlapping_caregivers(): void
    {
        $family = $this->family();
        $one = $this->caregiver();
        $two = $this->caregiver();
        $elderly = $this->elderly($family);
        $first = $this->requestFixture($family, $one, $elderly);
        $second = $this->requestFixture($family, $two, $elderly);
        app(BookingService::class)->transition($one->user, $first, ['action' => 'accept']);
        $this->actingAs($two->user)->patch('/requests/'.$second->id, ['action' => 'accept'])->assertSessionHasErrors('starts_at');
    }

    public function test_reassignment_is_atomic_and_preserves_original_conversation_privacy(): void
    {
        $family = $this->family();
        $one = $this->caregiver();
        $two = $this->caregiver();
        $booking = $this->requestFixture($family, $one, $this->elderly($family));
        app(BookingService::class)->transition($one->user, $booking, ['action' => 'accept']);
        $oldConversation = $booking->conversation;
        $this->actingAs($this->administrator())->post('/admin/requests/'.$booking->id.'/reassign', ['caregiver_profile_id' => $two->id, 'reason' => 'Synthetic administrative reassignment for testing.'])->assertSessionHasNoErrors();
        $this->assertSame('cancelled', $booking->fresh()->status);
        $replacement = ServiceRequest::where('id', '!=', $booking->id)->firstOrFail();
        $this->assertSame('pending', $replacement->status);
        $this->assertSame($two->id, $replacement->caregiver_profile_id);
        $this->actingAs($two->user)->get('/messages/'.$oldConversation->id)->assertForbidden();
        $this->actingAs($one->user)->get('/messages/'.$replacement->conversation->id)->assertForbidden();
        $this->actingAs($family)->post('/admin/requests/'.$replacement->id.'/reassign', ['caregiver_profile_id' => $one->id, 'reason' => 'Unauthorized administrative reassignment.'])->assertForbidden();
    }

    public function test_invalid_reassignment_does_not_cancel_original_booking(): void
    {
        $family = $this->family();
        $one = $this->caregiver();
        $two = $this->caregiver();
        $booking = $this->requestFixture($family, $one, $this->elderly($family));
        app(BookingService::class)->transition($one->user, $booking, ['action' => 'accept']);
        $two->services()->detach();
        $this->actingAs($this->administrator())->post('/admin/requests/'.$booking->id.'/reassign', ['caregiver_profile_id' => $two->id, 'reason' => 'Synthetic ineligible replacement for atomicity test.'])->assertNotFound();
        $this->assertSame('scheduled', $booking->fresh()->status);
        $this->assertSame('scheduled', $booking->fresh()->appointment->status);
        $this->assertDatabaseCount('service_requests', 1);
    }

    public function test_catalog_and_support_settings_persist_and_audit_metadata_is_encrypted(): void
    {
        $admin = $this->administrator();
        $this->actingAs($admin)->put('/admin/settings', ['support_email' => 'support@example.test'])->assertSessionHasNoErrors();
        $this->get('/contact')->assertInertia(fn (Assert $p) => $p->where('supportEmail', 'support@example.test'));
        $this->post('/admin/catalog', ['kind' => 'service', 'name' => 'Synthetic support category', 'description' => 'Fictional test entry', 'active' => true])->assertSessionHasNoErrors();
        $this->assertDatabaseHas('care_services', ['name' => 'Synthetic support category']);
        $this->post('/admin/catalog', ['kind' => 'service', 'name' => 'Synthetic support category', 'active' => true])->assertSessionHasErrors('name');
        $this->assertTrue(AuditLog::where('action', 'settings.updated')->exists());
        $this->assertStringNotContainsString('support_email', DB::table('audit_logs')->where('action', 'settings.updated')->value('metadata'));
    }

    public function test_administrator_status_changes_and_final_admin_protection(): void
    {
        $admin = $this->administrator();
        $family = $this->family();
        $this->actingAs($admin)->patch('/admin/users/'.$family->id, ['status' => 'suspended', 'reason' => 'Synthetic account review for security testing.'])->assertSessionHasNoErrors();
        $this->assertSame('suspended', $family->fresh()->status);
        $this->patch('/admin/users/'.$admin->id, ['status' => 'inactive', 'reason' => 'Synthetic self suspension should be denied.'])->assertSessionHasErrors('status');
        $this->delete('/settings/profile', ['password' => 'password'])->assertSessionHasErrors('password');
        $this->assertFalse($admin->fresh()->trashed());
        $this->actingAs($family->fresh())->get('/appointments')->assertForbidden();
    }

    public function test_admin_provisioning_is_a_validated_console_operation(): void
    {
        $this->artisan('care:admin')->expectsQuestion('Administrator name', 'Synthetic Provisioned Admin')->expectsQuestion('Administrator email', 'provisioned@example.test')->expectsQuestion('Administrator password', 'Synthetic-care-123!')->expectsOutputToContain('Administrator created')->assertSuccessful();
        $admin = User::where('email', 'provisioned@example.test')->firstOrFail();
        $this->assertTrue($admin->isAdmin());
        $this->assertTrue($admin->hasVerifiedEmail());
    }

    public function test_production_admin_requires_mfa_for_all_private_administrative_access(): void
    {
        $admin = $this->administrator();
        $this->app['env'] = 'production';
        $this->actingAs($admin)->get('/admin')->assertRedirect('/settings/security');
        $this->get('/elderly')->assertRedirect('/settings/security');
    }
}
