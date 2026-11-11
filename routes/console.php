<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Schedule::command('care:retention --execute')->dailyAt('02:30')->timezone('Asia/Manila')->withoutOverlapping()->when(fn () => config('care.retention_policy_approved'));
