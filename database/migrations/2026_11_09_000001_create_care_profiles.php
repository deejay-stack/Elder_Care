<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('role', 20)->default('family')->index();
            $table->string('status', 20)->default('active')->index();
            $table->softDeletes();
        });
        Schema::create('caregiver_profiles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $table->text('biography')->nullable();
            $table->string('service_area', 120)->nullable()->index();
            $table->unsignedTinyInteger('years_experience')->default(0);
            $table->string('photo_path')->nullable();
            $table->string('review_status', 20)->default('pending')->index();
            $table->timestamp('verified_at')->nullable();
            $table->boolean('is_demo')->default(false);
            $table->timestamps();
        });
        foreach (['skills', 'care_services'] as $name) {
            Schema::create($name, function (Blueprint $table) {
                $table->id();
                $table->string('name', 100)->unique();
                $table->string('description', 500)->nullable();
                $table->boolean('active')->default(true);
                $table->timestamps();
            });
        }
        foreach (['caregiver_skill' => 'skill_id', 'caregiver_service' => 'care_service_id'] as $name => $reference) {
            Schema::create($name, function (Blueprint $table) use ($reference) {
                $table->foreignId('caregiver_profile_id')->constrained()->cascadeOnDelete();
                $table->foreignId($reference)->constrained()->cascadeOnDelete();
                $table->primary(['caregiver_profile_id', $reference]);
            });
        }
        Schema::create('caregiver_credentials', function (Blueprint $table) {
            $table->id();
            $table->foreignId('caregiver_profile_id')->constrained()->cascadeOnDelete();
            $table->string('title', 150);
            $table->string('issuer', 150);
            $table->string('file_path');
            $table->string('original_name');
            $table->string('mime_type', 100);
            $table->unsignedInteger('size');
            $table->string('status', 20)->default('pending');
            $table->timestamps();
        });
        Schema::create('caregiver_verifications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('caregiver_profile_id')->constrained()->cascadeOnDelete();
            $table->foreignId('reviewer_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('decision', 20);
            $table->text('notes');
            $table->timestamps();
        });
        Schema::create('caregiver_availability', function (Blueprint $table) {
            $table->id();
            $table->foreignId('caregiver_profile_id')->constrained()->cascadeOnDelete();
            $table->unsignedTinyInteger('weekday');
            $table->time('starts_at');
            $table->time('ends_at');
            $table->unique(['caregiver_profile_id', 'weekday']);
        });
        Schema::create('caregiver_unavailable_dates', function (Blueprint $table) {
            $table->id();
            $table->foreignId('caregiver_profile_id')->constrained()->cascadeOnDelete();
            $table->date('date');
            $table->unique(['caregiver_profile_id', 'date']);
        });
        Schema::create('elderly_profiles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('family_id')->constrained('users')->restrictOnDelete();
            $table->string('full_name', 150);
            $table->date('date_of_birth');
            $table->text('address');
            $table->text('emergency_contact');
            $table->text('care_instructions')->nullable();
            $table->timestamp('archived_at')->nullable();
            $table->timestamps();
        });
        Schema::create('elderly_family_access', function (Blueprint $table) {
            $table->foreignId('elderly_profile_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('permission', 10)->default('view');
            $table->primary(['elderly_profile_id', 'user_id']);
        });
        Schema::create('care_needs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('elderly_profile_id')->constrained()->cascadeOnDelete();
            $table->foreignId('care_service_id')->constrained()->restrictOnDelete();
            $table->unique(['elderly_profile_id', 'care_service_id']);
        });
        Schema::create('privacy_consents', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('elderly_profile_id')->nullable()->constrained()->nullOnDelete();
            $table->string('purpose', 80);
            $table->string('notice_version', 20);
            $table->timestamp('accepted_at');
        });
    }

    public function down(): void
    {
        foreach (['privacy_consents', 'care_needs', 'elderly_family_access', 'elderly_profiles', 'caregiver_unavailable_dates', 'caregiver_availability', 'caregiver_verifications', 'caregiver_credentials', 'caregiver_service', 'caregiver_skill', 'care_services', 'skills', 'caregiver_profiles'] as $name) {
            Schema::dropIfExists($name);
        }
        Schema::table('users', function (Blueprint $table) {
            $table->dropIndex(['role']);
            $table->dropIndex(['status']);
            $table->dropColumn(['role', 'status', 'deleted_at']);
        });
    }
};
