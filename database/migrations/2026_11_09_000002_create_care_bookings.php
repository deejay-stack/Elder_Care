<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('service_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('family_id')->constrained('users')->restrictOnDelete();
            $table->foreignId('caregiver_profile_id')->constrained()->restrictOnDelete();
            $table->foreignId('elderly_profile_id')->constrained()->restrictOnDelete();
            $table->foreignId('care_service_id')->constrained()->restrictOnDelete();
            $table->text('requirements');
            $table->dateTime('starts_at')->index();
            $table->dateTime('ends_at');
            $table->string('status', 30)->default('pending')->index();
            $table->uuid('submission_token');
            $table->unique(['family_id', 'submission_token']);
            $table->timestamps();
        });
        Schema::create('appointments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('service_request_id')->unique()->constrained()->restrictOnDelete();
            $table->foreignId('caregiver_profile_id')->constrained()->restrictOnDelete();
            $table->foreignId('elderly_profile_id')->constrained()->restrictOnDelete();
            $table->dateTime('starts_at');
            $table->dateTime('ends_at');
            $table->string('status', 20)->default('scheduled');
            $table->dateTime('proposed_start')->nullable();
            $table->dateTime('proposed_end')->nullable();
            $table->foreignId('proposed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->text('change_reason')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->index(['caregiver_profile_id', 'status', 'starts_at', 'ends_at'], 'caregiver_booking_lookup');
            $table->index(['elderly_profile_id', 'status', 'starts_at', 'ends_at'], 'elderly_booking_lookup');
            $table->timestamps();
        });
        Schema::create('care_tasks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('appointment_id')->constrained()->cascadeOnDelete();
            $table->string('title', 200);
            $table->string('status', 20)->default('pending');
            $table->timestamps();
        });
        Schema::create('care_activity_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('appointment_id')->constrained()->restrictOnDelete();
            $table->foreignId('care_task_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('caregiver_id')->constrained('users')->restrictOnDelete();
            $table->text('note');
            $table->string('task_status', 20)->nullable();
            $table->timestamp('recorded_at')->index();
        });
    }

    public function down(): void
    {
        foreach (['care_activity_logs', 'care_tasks', 'appointments', 'service_requests'] as $name) {
            Schema::dropIfExists($name);
        }
    }
};
