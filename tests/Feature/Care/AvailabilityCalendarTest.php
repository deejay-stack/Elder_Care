<?php

namespace Tests\Feature\Care;

use App\Services\BookingService;
use Database\Seeders\CatalogSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Support\CareFixtures;
use Tests\TestCase;

class AvailabilityCalendarTest extends TestCase
{
    use CareFixtures, RefreshDatabase;

    public function test_suggested_slots_exclude_confirmed_caregiver_appointments_and_time_off(): void
    {
        $this->seed(CatalogSeeder::class);
        $family = $this->family();
        $caregiver = $this->caregiver();
        $elderly = $this->elderly($family);
        $booking = $this->requestFixture($family, $caregiver, $elderly);
        app(BookingService::class)->transition($caregiver->user, $booking, ['action' => 'accept']);
        $date = $booking->starts_at->timezone('Asia/Manila')->toDateString();
        $response = $this->actingAs($family)->getJson('/caregivers/'.$caregiver->id.'/availability-calendar?month='.substr($date, 0, 7).'&duration=60');
        $response->assertOk();
        $day = collect($response->json('days'))->firstWhere('date', $date);
        $this->assertNotContains($date.'T10:00', array_column($day['slots'], 'starts_at'));
        $this->assertContains($date.'T11:00', array_column($day['slots'], 'starts_at'));
        $caregiver->unavailableDates()->create(['date' => $date]);
        $response = $this->getJson('/caregivers/'.$caregiver->id.'/availability-calendar?month='.substr($date, 0, 7));
        $this->assertFalse(collect($response->json('days'))->firstWhere('date', $date)['available']);
    }

    public function test_elderly_schedule_filter_is_authorized_and_excludes_other_caregiver_conflicts(): void
    {
        $this->seed(CatalogSeeder::class);
        $family = $this->family();
        $caregiver = $this->caregiver();
        $other = $this->caregiver();
        $elderly = $this->elderly($family);
        $booking = $this->requestFixture($family, $other, $elderly);
        app(BookingService::class)->transition($other->user, $booking, ['action' => 'accept']);
        $date = $booking->starts_at->timezone('Asia/Manila')->toDateString();
        $url = '/caregivers/'.$caregiver->id.'/availability-calendar?month='.substr($date, 0, 7).'&elderly_id='.$elderly->id;
        $this->actingAs($this->family())->getJson($url)->assertForbidden();
        $response = $this->actingAs($family)->getJson($url)->assertOk();
        $day = collect($response->json('days'))->firstWhere('date', $date);
        $this->assertNotContains($date.'T10:00', array_column($day['slots'], 'starts_at'));
        $this->getJson($url.'&duration=999')->assertUnprocessable();
    }
}
