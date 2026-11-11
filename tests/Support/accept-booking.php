<?php

use App\Models\ServiceRequest;
use App\Models\User;
use App\Services\BookingService;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

require __DIR__.'/../../vendor/autoload.php';
$app = require __DIR__.'/../../bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();
if (! $app->environment('testing') || DB::connection()->getDatabaseName() !== 'elder_care_direct_test') {
    exit(99);
}
try {
    app(BookingService::class)->transition(User::findOrFail((int) $argv[2]), ServiceRequest::findOrFail((int) $argv[1]), ['action' => 'accept']);
    exit(0);
} catch (ValidationException $error) {
    exit(2);
}
