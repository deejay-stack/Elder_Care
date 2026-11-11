<?php

namespace Tests\Feature\Care;

use App\Services\BookingService;
use Database\Seeders\CatalogSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Support\CareFixtures;
use Tests\TestCase;

class AvailabilityFormattingTest extends TestCase
{
    use CareFixtures, RefreshDatabase;

    public function test_time_only_values_are_canonical_in_storage_models_and_page_props(): void
    {
        $this->seed(CatalogSeeder::class);
        $profile = $this->caregiver();
        $hours = $profile->availability()->first();
        $hours->update(['starts_at' => '09:00', 'ends_at' => '17:00']);
        $stored = DB::table('caregiver_availability')->where('id', $hours->id)->first();
        $this->assertSame('09:00:00', $stored->starts_at);
        $this->assertSame('17:00:00', $stored->ends_at);
        $this->assertSame('09:00:00', $hours->fresh()->starts_at);
        $this->assertSame('17:00:00', $hours->fresh()->toArray()['ends_at']);
        $this->actingAs($profile->user)->get('/caregiver/availability')->assertInertia(fn (Assert $page) => $page
            ->where('days.0.starts_at', '09:00:00')->where('days.0.ends_at', '17:00:00'));
        $hours->update(['starts_at' => '00:00', 'ends_at' => '23:59']);
        $this->assertSame('00:00:00', $hours->fresh()->starts_at);
        $this->assertSame('23:59:00', $hours->fresh()->ends_at);
        $hours->update(['starts_at' => '09:00:15', 'ends_at' => '17:00:30']);
        $this->assertSame('09:00:15', $hours->fresh()->starts_at);
        $this->assertSame('17:00:30', $hours->fresh()->ends_at);
    }

    public function test_services_can_start_and_end_exactly_at_saved_available_hours(): void
    {
        $this->seed(CatalogSeeder::class);
        $family = $this->family();
        $profile = $this->caregiver();
        $elderly = $this->elderly($family);
        $days = array_map(fn ($day) => ['weekday' => $day, 'starts_at' => '09:00', 'ends_at' => '17:00'], range(0, 6));
        $this->actingAs($profile->user)->put('/caregiver/availability', ['days' => $days, 'unavailable_dates' => []])->assertSessionHasNoErrors();
        $data = $this->bookingData($profile, $elderly);
        $date = substr($data['starts_at'], 0, 10);
        $data['starts_at'] = $date.'T09:00';
        $data['ends_at'] = $date.'T17:00';
        $this->actingAs($family)->get('/caregivers?date='.$date.'&from=09:00&to=17:00')->assertInertia(fn (Assert $page) => $page->has('caregivers.data', 1));
        $booking = app(BookingService::class)->create($family, $data);
        app(BookingService::class)->transition($profile->user, $booking, ['action' => 'accept']);
        $this->assertSame('scheduled', $booking->fresh()->status);
        $this->assertSame('09:00', $booking->appointment->starts_at->timezone('Asia/Manila')->format('H:i'));
        $this->assertSame('17:00', $booking->appointment->ends_at->timezone('Asia/Manila')->format('H:i'));
    }
}
