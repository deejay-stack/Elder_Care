<?php

namespace App\Http\Controllers;

use App\Models\CareService;
use App\Models\SystemSetting;
use App\Services\CaregiverDirectory;
use Inertia\Inertia;

class PublicPageController extends Controller
{
    public function home(CaregiverDirectory $directory)
    {
        return Inertia::render('welcome', ['services' => CareService::where('active', true)->get(['id', 'name', 'description']), 'caregivers' => $directory->query([])->limit(3)->get()->map(fn ($c) => $directory->card($c))]);
    }

    public function info(string $page)
    {
        return Inertia::render('public/info', ['page' => $page, 'supportEmail' => SystemSetting::find('support_email')?->value]);
    }
}
