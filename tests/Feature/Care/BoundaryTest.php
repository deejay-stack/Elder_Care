<?php

namespace Tests\Feature\Care;

use App\Models\CareService;
use App\Models\Skill;
use Database\Seeders\CatalogSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Support\CareFixtures;
use Tests\TestCase;

class BoundaryTest extends TestCase
{
    use CareFixtures, RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(CatalogSeeder::class);
    }

    public function test_directory_pagination_and_combined_skill_service_filters_use_database_records(): void
    {
        $profiles = collect();
        for ($i = 0; $i < 14; $i++) {
            $profile = $this->caregiver();
            $profile->user->update(['name' => 'Synthetic Search Person '.$i]);
            $profiles->push($profile);
        }
        $skill = Skill::first();
        $service = CareService::first();
        foreach ($profiles->skip(1) as $profile) {
            $profile->skills()->detach($skill->id);
        }
        $this->get('/caregivers?q=Synthetic%20Search')->assertInertia(fn (Assert $p) => $p->has('caregivers.data', 12)->where('caregivers.total', 14)->where('caregivers.last_page', 2));
        $this->get('/caregivers?q=Synthetic%20Search&page=2')->assertInertia(fn (Assert $p) => $p->has('caregivers.data', 2));
        $this->get('/caregivers?q=Synthetic%20Search&skill='.$skill->id.'&service='.$service->id.'&experience=4&qualification=Synthetic&area=Buenavista')->assertInertia(fn (Assert $p) => $p->has('caregivers.data', 1)->where('caregivers.data.0.id', $profiles->first()->id));
        $profiles->first()->services()->detach($service->id);
        $this->get('/caregivers?skill='.$skill->id.'&service='.$service->id)->assertInertia(fn (Assert $p) => $p->has('caregivers.data', 0));
    }

    public function test_login_and_account_recovery_endpoints_are_rate_limited(): void
    {
        for ($i = 0; $i < 5; $i++) {
            $this->post('/login', ['email' => 'unknown@example.test', 'password' => 'invalid'])->assertRedirect();
        }
        $this->post('/login', ['email' => 'unknown@example.test', 'password' => 'invalid'])->assertStatus(429);
        for ($i = 0; $i < 10; $i++) {
            $this->post('/forgot-password', ['email' => 'unknown@example.test'])->assertRedirect();
        }
        $this->post('/forgot-password', ['email' => 'unknown@example.test'])->assertStatus(429);
    }
}
