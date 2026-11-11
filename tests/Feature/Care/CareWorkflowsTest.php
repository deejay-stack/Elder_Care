<?php

namespace Tests\Feature\Care;

use App\Models\AuditLog;
use App\Models\CareActivityLog;
use App\Models\CareService;
use App\Models\ElderlyProfile;
use App\Models\ServiceRequest;
use App\Models\User;
use App\Services\BookingService;
use Carbon\CarbonImmutable;
use Database\Seeders\CatalogSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Support\CareFixtures;
use Tests\TestCase;

class CareWorkflowsTest extends TestCase
{
    use CareFixtures, RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(CatalogSeeder::class);
        Storage::fake('local');
    }

    public function test_registration_permits_family_and_caregiver_but_rejects_administrator(): void
    {
        foreach (['family', 'caregiver'] as $role) {
            $this->post('/register', ['name' => 'Synthetic '.$role, 'email' => $role.'@example.test', 'role' => $role, 'password' => 'Example-care-123!', 'password_confirmation' => 'Example-care-123!', 'privacy_accepted' => true])->assertSessionHasNoErrors();
            $this->assertSame($role, User::where('email', $role.'@example.test')->first()->role);
            $this->post('/logout');
        }
        $this->post('/register', ['name' => 'Unauthorized admin', 'email' => 'forbidden@example.test', 'role' => 'admin', 'password' => 'Example-care-123!', 'password_confirmation' => 'Example-care-123!', 'privacy_accepted' => true])->assertSessionHasErrors('role');
        $this->assertDatabaseMissing('users', ['email' => 'forbidden@example.test']);
        $this->assertDatabaseCount('privacy_consents', 2);
    }

    public function test_duplicate_registration_and_missing_privacy_acknowledgement_are_rejected(): void
    {
        $user = $this->family();
        $this->post('/register', ['name' => 'Duplicate', 'email' => $user->email, 'password' => 'Example-care-123!', 'password_confirmation' => 'Example-care-123!'])->assertSessionHasErrors(['email', 'privacy_accepted']);
    }

    public function test_disabled_login_and_existing_session_are_blocked(): void
    {
        $user = $this->family();
        $user->forceFill(['status' => 'suspended'])->save();
        $this->post('/login', ['email' => $user->email, 'password' => 'password'])->assertSessionHasErrors('email');
        $this->assertGuest();
        $this->actingAs($user)->get('/elderly')->assertForbidden();
        $this->assertGuest();
    }

    public function test_family_cannot_access_administration_or_caregiver_editor(): void
    {
        $this->actingAs($this->family())->get('/admin')->assertForbidden();
        $this->get('/admin/reports')->assertForbidden();
        $this->get('/caregiver/profile')->assertForbidden();
    }

    public function test_unknown_and_known_password_recovery_have_identical_public_responses(): void
    {
        $user = $this->family();
        $known = $this->from('/forgot-password')->post('/forgot-password', ['email' => $user->email]);
        $known->assertRedirect('/forgot-password')->assertSessionHasNoErrors();
        $status = session('status');
        $this->post('/forgot-password', ['email' => 'unknown@example.test'])->assertRedirect('/forgot-password')->assertSessionHasNoErrors()->assertSessionHas('status', $status);
    }

    public function test_family_creates_updates_and_privately_stores_elderly_information(): void
    {
        $family = $this->family();
        $data = ['full_name' => 'Fictional Beneficiary', 'date_of_birth' => '1950-01-01', 'address' => 'Private synthetic address', 'emergency_contact' => 'Fictional guardian', 'care_instructions' => 'Private routine', 'care_needs' => [CareService::first()->id], 'permission_confirmed' => true];
        $this->actingAs($family)->post('/elderly', $data)->assertSessionHasNoErrors();
        $elderly = ElderlyProfile::firstOrFail();
        $this->assertSame($family->id, $elderly->family_id);
        $this->assertSame('Private synthetic address', $elderly->address);
        $this->assertNotSame('Private synthetic address', DB::table('elderly_profiles')->value('address'));
        $this->put('/elderly/'.$elderly->id, [...$data, 'full_name' => 'Updated Fictional Beneficiary'])->assertSessionHasNoErrors();
        $this->assertSame('Updated Fictional Beneficiary', $elderly->fresh()->full_name);
        $this->actingAs($this->family())->get('/elderly/'.$elderly->id)->assertForbidden();
        $this->put('/elderly/'.$elderly->id, $data)->assertForbidden();
    }

    public function test_shared_family_view_access_does_not_grant_edit_permission(): void
    {
        $owner = $this->family();
        $viewer = $this->family();
        $elderly = $this->elderly($owner);
        $this->actingAs($owner)->post('/elderly/'.$elderly->id.'/access', ['email' => $viewer->email, 'permission' => 'view'])->assertSessionHasNoErrors();
        $this->actingAs($viewer)->get('/elderly/'.$elderly->id)->assertOk();
        $this->get('/elderly/'.$elderly->id.'/edit')->assertForbidden();
        $this->actingAs($owner)->post('/elderly/'.$elderly->id.'/access', ['email' => $viewer->email, 'permission' => 'revoke'])->assertSessionHasNoErrors();
        $this->actingAs($viewer)->get('/elderly/'.$elderly->id)->assertForbidden();
    }

    public function test_search_returns_only_eligible_profiles_and_filters_real_records(): void
    {
        $approved = $this->caregiver();
        $this->caregiver(false);
        $suspended = $this->caregiver();
        $suspended->user->forceFill(['status' => 'suspended'])->save();
        $this->get('/caregivers?area=Buenavista&experience=3')->assertInertia(fn (Assert $page) => $page->component('caregivers/index')->has('caregivers.data', 1)->where('caregivers.data.0.id', $approved->id)->missing('caregivers.data.0.user.email')->missing('caregivers.data.0.credentials.0.file_path'));
        $this->get('/caregivers?area=NoMatchingArea')->assertInertia(fn (Assert $page) => $page->has('caregivers.data', 0));
        $this->get('/caregivers?qualification=Synthetic')->assertInertia(fn (Assert $page) => $page->has('caregivers.data', 1));
    }

    public function test_private_credentials_obey_file_rules_and_owner_permissions(): void
    {
        $profile = $this->caregiver();
        $this->actingAs($profile->user)->post('/caregiver/credentials', ['title' => 'Updated qualification', 'issuer' => 'Synthetic institute', 'document' => UploadedFile::fake()->create('unsafe.svg', 1, 'image/svg+xml')])->assertSessionHasErrors('document');
        $this->post('/caregiver/credentials', ['title' => 'Updated qualification', 'issuer' => 'Synthetic institute', 'document' => UploadedFile::fake()->image('credential.png')])->assertSessionHasNoErrors();
        $credential = $profile->credentials()->latest('id')->first();
        $this->assertSame('pending', $profile->fresh()->review_status);
        Storage::disk('local')->assertExists($credential->file_path);
        $this->actingAs($this->family())->get('/credentials/'.$credential->id.'/download')->assertForbidden();
        $this->actingAs($this->administrator())->get('/credentials/'.$credential->id.'/download')->assertOk()->assertHeader('x-content-type-options', 'nosniff');
    }

    public function test_admin_review_changes_search_eligibility_and_creates_audit_and_notification(): void
    {
        $profile = $this->caregiver(false);
        $admin = $this->administrator();
        $this->actingAs($admin)->post('/admin/caregivers/'.$profile->id.'/review', ['decision' => 'approved', 'notes' => 'Synthetic credentials reviewed for this test.', 'review_confirmed' => true])->assertSessionHasNoErrors();
        $this->assertSame('approved', $profile->fresh()->review_status);
        $this->assertSame(1, $profile->verifications()->count());
        $this->assertSame(1, $profile->user->notifications()->count());
        $this->assertTrue(AuditLog::where('action', 'caregiver.approved')->exists());
        $this->post('/admin/caregivers/'.$profile->id.'/review', ['decision' => 'rejected', 'notes' => 'Synthetic rejection for workflow verification.'])->assertSessionHasNoErrors();
        $this->get('/caregivers/'.$profile->id)->assertNotFound();
    }

    public function test_request_submission_is_persistent_and_idempotent(): void
    {
        $family = $this->family();
        $caregiver = $this->caregiver();
        $elderly = $this->elderly($family);
        $data = $this->bookingData($caregiver, $elderly);
        $this->actingAs($family)->post('/requests', $data)->assertSessionHasNoErrors();
        $this->post('/requests', $data)->assertSessionHasNoErrors();
        $this->assertDatabaseCount('service_requests', 1);
        $booking = ServiceRequest::first();
        $this->assertSame('pending', $booking->status);
        $this->assertSame(2, $booking->conversation->participants()->count());
        $this->assertSame('02:00', $booking->starts_at->format('H:i'));
        $this->assertSame(1, $caregiver->user->notifications()->count());
        $this->assertNotSame($data['requirements'], DB::table('service_requests')->value('requirements'));
    }

    public function test_family_cannot_book_another_familys_elderly_profile(): void
    {
        $family = $this->family();
        $caregiver = $this->caregiver();
        $elderly = $this->elderly($this->family());
        $this->actingAs($family)->post('/requests', $this->bookingData($caregiver, $elderly))->assertForbidden();
        $this->assertDatabaseCount('service_requests', 0);
    }

    public function test_acceptance_creates_one_appointment_and_invalid_transitions_are_denied(): void
    {
        $family = $this->family();
        $caregiver = $this->caregiver();
        $booking = $this->requestFixture($family, $caregiver, $this->elderly($family));
        $this->actingAs($family)->patch('/requests/'.$booking->id, ['action' => 'accept'])->assertForbidden();
        $this->actingAs($caregiver->user)->patch('/requests/'.$booking->id, ['action' => 'accept'])->assertSessionHasNoErrors();
        $this->patch('/requests/'.$booking->id, ['action' => 'accept'])->assertSessionHasErrors('action');
        $this->assertDatabaseCount('appointments', 1);
        $this->assertDatabaseCount('care_tasks', 3);
        $this->assertSame('scheduled', $booking->fresh()->status);
    }

    public function test_declined_request_never_becomes_an_appointment(): void
    {
        $family = $this->family();
        $caregiver = $this->caregiver();
        $booking = $this->requestFixture($family, $caregiver, $this->elderly($family));
        $this->actingAs($caregiver->user)->patch('/requests/'.$booking->id, ['action' => 'decline', 'reason' => 'Synthetic request cannot be accommodated.'])->assertSessionHasNoErrors();
        $this->assertSame('declined', $booking->fresh()->status);
        $this->assertDatabaseCount('appointments', 0);
        $this->patch('/requests/'.$booking->id, ['action' => 'start'])->assertSessionHasErrors('action');
    }

    public function test_conflicting_acceptance_is_blocked_and_adjacent_appointments_are_allowed(): void
    {
        $family = $this->family();
        $caregiver = $this->caregiver();
        $elderly = $this->elderly($family);
        $first = $this->requestFixture($family, $caregiver, $elderly);
        $second = $this->requestFixture($family, $caregiver, $elderly);
        $this->actingAs($caregiver->user)->patch('/requests/'.$first->id, ['action' => 'accept'])->assertSessionHasNoErrors();
        $this->patch('/requests/'.$second->id, ['action' => 'accept'])->assertSessionHasErrors('starts_at');
        $data = $this->bookingData($caregiver, $elderly);
        $start = CarbonImmutable::parse($first->ends_at)->timezone('Asia/Manila');
        $third = app(BookingService::class)->create($family, [...$data, 'starts_at' => $start->format('Y-m-d\TH:i'), 'ends_at' => $start->addHour()->format('Y-m-d\TH:i')]);
        $this->patch('/requests/'.$third->id, ['action' => 'accept'])->assertSessionHasNoErrors();
        $this->assertDatabaseCount('appointments', 2);
    }

    public function test_unavailable_dates_and_past_times_cannot_be_requested(): void
    {
        $family = $this->family();
        $caregiver = $this->caregiver();
        $elderly = $this->elderly($family);
        $data = $this->bookingData($caregiver, $elderly);
        $caregiver->unavailableDates()->create(['date' => substr($data['starts_at'], 0, 10)]);
        $this->actingAs($family)->post('/requests', $data)->assertSessionHasErrors('starts_at');
        $caregiver->unavailableDates()->delete();
        $this->post('/requests', [...$data, 'starts_at' => '2000-01-01T10:00', 'ends_at' => '2000-01-01T11:00'])->assertSessionHasErrors('starts_at');
    }

    public function test_reschedule_requires_other_participant_and_preserves_old_reservation_until_approval(): void
    {
        $family = $this->family();
        $caregiver = $this->caregiver();
        $booking = $this->requestFixture($family, $caregiver, $this->elderly($family));
        app(BookingService::class)->transition($caregiver->user, $booking, ['action' => 'accept']);
        $old = $booking->fresh()->starts_at->toISOString();
        $start = CarbonImmutable::parse($old)->timezone('Asia/Manila')->addDay();
        $this->actingAs($family)->patch('/requests/'.$booking->id, ['action' => 'reschedule', 'starts_at' => $start->format('Y-m-d\TH:i'), 'ends_at' => $start->addHour()->format('Y-m-d\TH:i'), 'reason' => 'Synthetic family schedule adjustment.'])->assertSessionHasNoErrors();
        $this->assertSame($old, $booking->fresh()->appointment->starts_at->toISOString());
        $this->patch('/requests/'.$booking->id, ['action' => 'approve_reschedule'])->assertForbidden();
        $this->actingAs($caregiver->user)->patch('/requests/'.$booking->id, ['action' => 'approve_reschedule'])->assertSessionHasNoErrors();
        $this->assertSame($start->utc()->toISOString(), $booking->fresh()->appointment->starts_at->toISOString());
        $this->actingAs($family)->patch('/requests/'.$booking->id, ['action' => 'cancel', 'reason' => 'Synthetic cancellation after rescheduling.'])->assertSessionHasNoErrors();
        $this->assertSame('cancelled', $booking->fresh()->appointment->status);
    }

    public function test_only_assigned_caregiver_records_activity_and_access_expires_after_completion(): void
    {
        $family = $this->family();
        $caregiver = $this->caregiver();
        $elderly = $this->elderly($family);
        $booking = $this->requestFixture($family, $caregiver, $elderly);
        $this->actingAs($caregiver->user)->get('/elderly/'.$elderly->id)->assertForbidden();
        app(BookingService::class)->transition($caregiver->user, $booking, ['action' => 'accept']);
        $appointment = $booking->fresh()->appointment;
        $this->travelTo(CarbonImmutable::parse($appointment->starts_at)->addMinutes(10));
        $this->patch('/requests/'.$booking->id, ['action' => 'start'])->assertSessionHasNoErrors();
        $task = $appointment->tasks()->first();
        $this->actingAs($this->caregiver()->user)->post('/appointments/'.$appointment->id.'/activities', ['care_task_id' => $task->id, 'task_status' => 'completed', 'note' => 'Unauthorized note'])->assertForbidden();
        $this->actingAs($caregiver->user)->post('/appointments/'.$appointment->id.'/activities', ['care_task_id' => $task->id, 'task_status' => 'completed', 'note' => 'Synthetic factual activity completed.'])->assertSessionHasNoErrors();
        $this->assertSame('completed', $task->fresh()->status);
        $this->assertSame($appointment->id, CareActivityLog::first()->appointment_id);
        $this->assertNotSame('Synthetic factual activity completed.', DB::table('care_activity_logs')->value('note'));
        $this->actingAs($family)->get('/appointments/'.$appointment->id)->assertOk()->assertInertia(fn (Assert $p) => $p->where('activities.data.0.note', 'Synthetic factual activity completed.'));
        $this->actingAs($caregiver->user)->patch('/requests/'.$booking->id, ['action' => 'complete'])->assertSessionHasNoErrors();
        $this->get('/elderly/'.$elderly->id)->assertForbidden();
        $this->post('/appointments/'.$appointment->id.'/activities', ['note' => 'Late unauthorized note'])->assertForbidden();
    }

    public function test_messages_are_private_persistent_encrypted_and_idempotent(): void
    {
        $family = $this->family();
        $caregiver = $this->caregiver();
        $booking = $this->requestFixture($family, $caregiver, $this->elderly($family));
        $conversation = $booking->conversation;
        $payload = ['body' => '<script>synthetic plain text</script>', 'submission_token' => (string) Str::uuid()];
        $this->actingAs($family)->post('/messages/'.$conversation->id, $payload)->assertSessionHasNoErrors();
        $this->post('/messages/'.$conversation->id, $payload)->assertSessionHasNoErrors();
        $this->assertDatabaseCount('messages', 1);
        $this->assertNotSame($payload['body'], DB::table('messages')->value('body'));
        $this->actingAs($caregiver->user)->get('/messages/'.$conversation->id)->assertOk()->assertInertia(fn (Assert $page) => $page->where('messages.data.0.body', $payload['body']));
        $this->actingAs($this->family())->get('/messages/'.$conversation->id)->assertForbidden();
        $this->actingAs($this->administrator())->get('/messages/'.$conversation->id)->assertForbidden();
    }

    public function test_private_broadcast_channels_require_verified_participation(): void
    {
        $family = $this->family();
        $caregiver = $this->caregiver();
        $booking = $this->requestFixture($family, $caregiver, $this->elderly($family));
        config(['broadcasting.default' => 'reverb']);
        config(['broadcasting.connections.reverb.key' => 'synthetic-key', 'broadcasting.connections.reverb.secret' => 'synthetic-secret', 'broadcasting.connections.reverb.app_id' => 'synthetic-id']);
        require base_path('routes/channels.php');
        $payload = ['socket_id' => '123.456', 'channel_name' => 'private-conversation.'.$booking->conversation->id];
        $this->actingAs($family)->post('/broadcasting/auth', $payload)->assertOk();
        $this->actingAs($this->family())->post('/broadcasting/auth', $payload)->assertForbidden();
        $this->post('/broadcasting/auth', ['socket_id' => '123.456', 'channel_name' => 'private-account.'.$family->id])->assertForbidden();
    }

    public function test_notifications_are_owned_and_support_read_and_unread_states(): void
    {
        $family = $this->family();
        $caregiver = $this->caregiver();
        $this->requestFixture($family, $caregiver, $this->elderly($family));
        $notification = $caregiver->user->unreadNotifications()->first();
        $this->actingAs($family)->post('/notifications/'.$notification->id.'/read')->assertNotFound();
        $this->actingAs($caregiver->user)->post('/notifications/'.$notification->id.'/read')->assertSessionHasNoErrors();
        $this->assertNotNull($notification->fresh()->read_at);
        $this->post('/notifications/'.$notification->id.'/read')->assertSessionHasNoErrors();
        $this->assertNull($notification->fresh()->read_at);
    }

    public function test_reports_filter_real_records_and_prevent_csv_formula_injection(): void
    {
        $family = $this->family();
        $caregiver = $this->caregiver();
        $booking = $this->requestFixture($family, $caregiver, $this->elderly($family));
        app(BookingService::class)->transition($caregiver->user, $booking, ['action' => 'accept']);
        $caregiver->user->update(['name' => '=SYNTHETIC()']);
        $date = $booking->starts_at->timezone('Asia/Manila')->toDateString();
        $this->actingAs($this->administrator())->get('/admin/reports?from='.$date.'&to='.$date)->assertInertia(fn (Assert $p) => $p->has('records.data', 1)->where('records.data.0.status', 'scheduled'));
        $response = $this->get('/admin/reports?from='.$date.'&to='.$date.'&export=csv');
        $response->assertOk();
        $this->assertStringContainsString("'=SYNTHETIC()", $response->streamedContent());
        $this->assertStringNotContainsString('Synthetic private address', $response->streamedContent());
        $this->get('/admin/reports?from=2000-01-01&to=2000-01-02')->assertInertia(fn (Assert $p) => $p->has('records.data', 0));
    }
}
