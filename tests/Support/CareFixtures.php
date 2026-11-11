<?php

namespace Tests\Support;

use App\Models\CaregiverProfile;
use App\Models\CareService;
use App\Models\ElderlyProfile;
use App\Models\Skill;
use App\Models\User;
use App\Services\BookingService;
use Carbon\CarbonImmutable;
use Illuminate\Support\Str;

trait CareFixtures
{
    protected function family(): User
    {
        return User::factory()->create(['role' => 'family', 'status' => 'active']);
    }

    protected function administrator(): User
    {
        return User::factory()->create(['role' => 'admin', 'status' => 'active']);
    }

    protected function caregiver(bool $approved = true): CaregiverProfile
    {
        $user = User::factory()->create(['role' => 'caregiver', 'status' => 'active']);
        $profile = CaregiverProfile::create(['user_id' => $user->id, 'biography' => 'Synthetic caregiver with experience supporting agreed nonmedical daily routines.', 'service_area' => 'Buenavista', 'years_experience' => 4, 'review_status' => $approved ? 'approved' : 'pending', 'is_demo' => true]);
        $profile->skills()->sync(Skill::pluck('id'));
        $profile->services()->sync(CareService::pluck('id'));
        for ($day = 0; $day < 7; $day++) {
            $profile->availability()->create(['weekday' => $day, 'starts_at' => '00:00', 'ends_at' => '23:59']);
        }
        $profile->credentials()->create(['title' => 'Synthetic care training', 'issuer' => 'Fictional issuer', 'file_path' => 'credentials/synthetic.pdf', 'original_name' => 'synthetic.pdf', 'mime_type' => 'application/pdf', 'size' => 20, 'status' => $approved ? 'approved' : 'pending']);

        return $profile;
    }

    protected function elderly(User $family): ElderlyProfile
    {
        $profile = ElderlyProfile::create(['family_id' => $family->id, 'full_name' => 'Fictional Elderly Person', 'date_of_birth' => '1950-01-01', 'address' => 'Synthetic private address', 'emergency_contact' => 'Synthetic guardian, not a real contact', 'care_instructions' => 'Synthetic private care instructions']);
        $profile->needs()->sync(CareService::pluck('id'));

        return $profile;
    }

    protected function bookingData(CaregiverProfile $caregiver, ElderlyProfile $elderly): array
    {
        $start = CarbonImmutable::now('Asia/Manila')->addDays(2)->setTime(10, 0);

        return ['caregiver_profile_id' => $caregiver->id, 'elderly_profile_id' => $elderly->id, 'care_service_id' => CareService::first()->id, 'requirements' => 'Synthetic request for agreed nonmedical daily support.', 'starts_at' => $start->format('Y-m-d\TH:i'), 'ends_at' => $start->addHour()->format('Y-m-d\TH:i'), 'submission_token' => (string) Str::uuid()];
    }

    protected function requestFixture(User $family, CaregiverProfile $caregiver, ElderlyProfile $elderly)
    {
        return app(BookingService::class)->create($family, $this->bookingData($caregiver, $elderly));
    }
}
