<?php

use App\Http\Controllers\ActivityController;
use App\Http\Controllers\Admin\AssignmentController;
use App\Http\Controllers\Admin\CaregiverReviewController;
use App\Http\Controllers\Admin\OperationsController;
use App\Http\Controllers\Admin\ReportController;
use App\Http\Controllers\Admin\UserController;
use App\Http\Controllers\AppointmentController;
use App\Http\Controllers\AvailabilityCalendarController;
use App\Http\Controllers\CaregiverController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DirectoryController;
use App\Http\Controllers\ElderlyController;
use App\Http\Controllers\MessageController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\PublicPageController;
use App\Http\Controllers\RequestController;
use Illuminate\Support\Facades\Route;

Route::get('/', [PublicPageController::class, 'home'])->name('home');
Route::get('/caregivers', [DirectoryController::class, 'index'])->name('caregivers.index');
Route::get('/caregivers/{caregiver}/photo', [DirectoryController::class, 'photo']);
Route::get('/caregivers/{caregiver}', [DirectoryController::class, 'show'])->name('caregivers.show');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('/caregivers/{caregiver}/availability-calendar', AvailabilityCalendarController::class)->middleware('throttle:60,1');
    Route::get('dashboard', DashboardController::class)->name('dashboard');
    Route::resource('elderly', ElderlyController::class)->except('destroy');
    Route::post('/elderly/{elderly}/archive', [ElderlyController::class, 'archive']);
    Route::post('/elderly/{elderly}/access', [ElderlyController::class, 'access']);
    Route::get('/requests', [RequestController::class, 'index']);
    Route::get('/requests/create', [RequestController::class, 'create']);
    Route::post('/requests', [RequestController::class, 'store'])->middleware('throttle:20,1');
    Route::get('/requests/{serviceRequest}', [RequestController::class, 'show']);
    Route::patch('/requests/{serviceRequest}', [RequestController::class, 'update'])->middleware('throttle:30,1');
    Route::get('/appointments', [AppointmentController::class, 'index']);
    Route::get('/appointments/{appointment}', [AppointmentController::class, 'show']);
    Route::post('/appointments/{appointment}/activities', [ActivityController::class, 'store']);
    Route::post('/appointments/{appointment}/tasks', [ActivityController::class, 'task']);
    Route::get('/activities', [ActivityController::class, 'index']);
    Route::get('/messages', [MessageController::class, 'index']);
    Route::get('/messages/{conversation}', [MessageController::class, 'show']);
    Route::post('/messages/{conversation}', [MessageController::class, 'store'])->middleware('throttle:60,1');
    Route::get('/notifications', [NotificationController::class, 'index']);
    Route::post('/notifications/read', [NotificationController::class, 'read']);
    Route::post('/notifications/{id}/read', [NotificationController::class, 'read']);
    Route::get('/credentials/{credential}/download', [CaregiverController::class, 'download']);

    Route::middleware('role:caregiver')->prefix('caregiver')->group(function () {
        Route::patch('/credentials/{credential}', [CaregiverController::class, 'updateCredential']);
        Route::get('/profile', [CaregiverController::class, 'edit']);
        Route::post('/profile', [CaregiverController::class, 'update']);
        Route::post('/credentials', [CaregiverController::class, 'credential']);
        Route::get('/availability', [CaregiverController::class, 'availability']);
        Route::put('/availability', [CaregiverController::class, 'saveAvailability']);
    });

    Route::middleware('role:admin')->prefix('admin')->group(function () {
        Route::post('/requests/{serviceRequest}/reassign', AssignmentController::class);
        Route::get('/', App\Http\Controllers\Admin\DashboardController::class);
        Route::get('/users', [UserController::class, 'index']);
        Route::patch('/users/{user}', [UserController::class, 'update']);
        Route::get('/caregivers', [CaregiverReviewController::class, 'index']);
        Route::get('/caregivers/{caregiver}', [CaregiverReviewController::class, 'show']);
        Route::post('/caregivers/{caregiver}/review', [CaregiverReviewController::class, 'update']);
        Route::get('/reports', ReportController::class);
        Route::get('/audit', [OperationsController::class, 'audit']);
        Route::get('/communications', [OperationsController::class, 'communications']);
        Route::get('/settings', [OperationsController::class, 'settings']);
        Route::put('/settings', [OperationsController::class, 'updateSettings']);
        Route::post('/catalog', [OperationsController::class, 'catalog']);
    });
});

require __DIR__.'/settings.php';
Route::get('/{page}', [PublicPageController::class, 'info'])->whereIn('page', ['about', 'how-it-works', 'faq', 'contact', 'privacy', 'terms']);
