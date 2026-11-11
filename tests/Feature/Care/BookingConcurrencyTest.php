<?php

namespace Tests\Feature\Care;

use App\Models\Appointment;
use App\Models\ServiceRequest;
use Database\Seeders\CatalogSeeder;
use Illuminate\Foundation\Testing\DatabaseMigrations;
use Illuminate\Foundation\Testing\RefreshDatabaseState;
use Illuminate\Support\Facades\DB;
use Symfony\Component\Process\Process;
use Tests\Support\CareFixtures;
use Tests\TestCase;

class BookingConcurrencyTest extends TestCase
{
    use CareFixtures, DatabaseMigrations;

    public function test_independent_mysql_processes_cannot_double_book_a_caregiver(): void
    {
        if (DB::getDriverName() !== 'mysql') {
            $this->markTestSkipped('Run phpunit.mysql.xml to test actual MySQL row-lock concurrency.');
        }
        $this->seed(CatalogSeeder::class);
        $family = $this->family();
        $caregiver = $this->caregiver();
        $elderly = $this->elderly($family);
        $first = $this->requestFixture($family, $caregiver, $elderly);
        $second = $this->requestFixture($family, $caregiver, $elderly);
        $processes = [];
        foreach ([$first, $second] as $booking) {
            $process = new Process([PHP_BINARY, base_path('tests/Support/accept-booking.php'), (string) $booking->id, (string) $caregiver->user_id], base_path(), ['APP_ENV' => 'testing', 'DB_CONNECTION' => 'mysql', 'DB_DATABASE' => 'elder_care_direct_test', 'BROADCAST_CONNECTION' => 'null', 'QUEUE_CONNECTION' => 'sync', 'CACHE_STORE' => 'array', 'SESSION_DRIVER' => 'array']);
            $process->setTimeout(30);
            $process->start();
            $processes[] = $process;
        }
        $codes = array_map(fn ($p) => $p->wait(), $processes);
        sort($codes);
        $this->assertSame([0, 2], $codes, implode("\n", array_map(fn ($p) => $p->getErrorOutput().$p->getOutput(), $processes)));
        $this->assertSame(1, Appointment::where('caregiver_profile_id', $caregiver->id)->count());
        $this->assertSame(1, ServiceRequest::where('status', 'scheduled')->count());
    }

    protected function tearDown(): void
    {
        parent::tearDown();
        RefreshDatabaseState::$migrated = false;
    }
}
