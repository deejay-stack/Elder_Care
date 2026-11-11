<?php

namespace Database\Seeders;

use App\Models\CaregiverProfile;
use App\Models\CareService;
use App\Models\ElderlyProfile;
use App\Models\PrivacyConsent;
use App\Models\ServiceRequest;
use App\Models\Skill;
use App\Models\User;
use App\Services\Audit;
use App\Services\BookingService;
use Carbon\CarbonImmutable;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Storage;

class DemoSeeder extends Seeder
{
    public function run(): void
    {
        if (! app()->environment(['local', 'testing']) || strlen((string) env('DEMO_PASSWORD')) < 12) {
            throw new \RuntimeException('Demo seeding requires a local/testing environment and a private DEMO_PASSWORD of at least 12 characters.');
        }
        $this->call(CatalogSeeder::class);
        $family = $this->account('family', 'Demo Family', 'family@eldercare.example.test');
        $this->account('family', 'Demo Other Family', 'other-family@eldercare.example.test');
        $admin = $this->account('admin', 'Demo Administrator', 'admin@eldercare.example.test');
        $first = null;
        foreach ([['caregiver@eldercare.example.test', 'Demo Caregiver — Lina', 'Buenavista'], ['other-caregiver@eldercare.example.test', 'Demo Caregiver — Tomas', 'Tagbilaran']] as [$email, $name, $area]) {
            $user = $this->account('caregiver', $name, $email);
            $profile = CaregiverProfile::firstOrCreate(['user_id' => $user->id], ['biography' => 'Fictional demonstration caregiver profile for testing nonmedical companionship, daily routines and family coordination. This is not a real service provider.', 'service_area' => $area, 'years_experience' => 3, 'review_status' => 'approved', 'verified_at' => now(), 'is_demo' => true]);
            $profile->skills()->syncWithoutDetaching(Skill::pluck('id'));
            $profile->services()->syncWithoutDetaching(CareService::pluck('id'));
            for ($day = 0; $day < 7; $day++) {
                $profile->availability()->firstOrCreate(['weekday' => $day], ['starts_at' => '00:00', 'ends_at' => '23:59']);
            }
            $path = 'credentials/demo-'.$profile->id.'.png';
            if (! Storage::disk('local')->exists($path)) {
                $image = imagecreatetruecolor(800, 220);
                $background = imagecolorallocate($image, 246, 249, 246);
                $ink = imagecolorallocate($image, 25, 70, 61);
                imagefill($image, 0, 0, $background);
                imagestring($image, 5, 35, 45, 'FICTIONAL DEVELOPMENT CREDENTIAL', $ink);
                imagestring($image, 5, 35, 95, 'NOT A REAL CERTIFICATION OR VERIFIED PROFESSIONAL', $ink);
                ob_start();
                imagepng($image);
                $bytes = ob_get_clean();
                imagedestroy($image);
                Storage::disk('local')->put($path, $bytes);
            }
            $profile->credentials()->firstOrCreate(['title' => 'Fictional nonmedical assistance training'], ['issuer' => 'Synthetic development fixture — no real issuer', 'file_path' => $path, 'original_name' => 'fictional-credential.png', 'mime_type' => 'image/png', 'size' => Storage::disk('local')->size($path), 'status' => 'approved']);
            $profile->verifications()->firstOrCreate(['decision' => 'approved'], ['reviewer_id' => $admin->id, 'notes' => 'Synthetic development fixture. This is not an actual credential verification or a real professional.']);
            $first ??= $profile;
        }
        $elderly = ElderlyProfile::firstOrCreate(['family_id' => $family->id, 'full_name' => 'Sample Elderly Client'], ['date_of_birth' => '1950-01-01', 'address' => 'Fictional address in Buenavista, Bohol — demonstration only', 'emergency_contact' => 'Demo guardian — 000-000-0000 is not a real contact number', 'care_instructions' => 'Fictional record. Coordinate agreed nonmedical routines with the family.']);
        $elderly->needs()->syncWithoutDetaching(CareService::pluck('id'));
        PrivacyConsent::firstOrCreate(['user_id' => $family->id, 'elderly_profile_id' => $elderly->id, 'purpose' => 'synthetic_development_fixture'], ['notice_version' => '2026-11', 'accepted_at' => now()]);
        $token = '00000000-0000-4000-8000-000000000001';
        $booking = ServiceRequest::where('family_id', $family->id)->where('submission_token', $token)->first();
        if (! $booking) {
            $start = CarbonImmutable::now('Asia/Manila')->addDay()->setTime(10, 0);
            $booking = app(BookingService::class)->create($family, ['caregiver_profile_id' => $first->id, 'elderly_profile_id' => $elderly->id, 'care_service_id' => CareService::first()->id, 'requirements' => 'Fictional demonstration of companionship and agreed daily routines.', 'starts_at' => $start->format('Y-m-d\TH:i'), 'ends_at' => $start->addHour()->format('Y-m-d\TH:i'), 'submission_token' => $token]);
            app(BookingService::class)->transition($first->user, $booking, ['action' => 'accept']);
        }
        $this->command?->info('Fictional local accounts and care records prepared. The password remains private in .env (DEMO_PASSWORD).');
    }

    private function account(string $role, string $name, string $email): User
    {
        $user = User::where('email', $email)->first();
        if ($user) {
            if ($user->role !== $role) {
                throw new \RuntimeException('Existing demonstration email has an unexpected role; no privileges changed.');
            }

            return $user;
        }
        $user = User::create(['name' => $name, 'email' => $email, 'password' => env('DEMO_PASSWORD')]);
        $user->forceFill(['role' => $role, 'email_verified_at' => now()])->save();
        Audit::record($user, 'demo.account_provisioned', $user);

        return $user;
    }
}
