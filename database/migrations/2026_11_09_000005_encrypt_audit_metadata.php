<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('audit_logs', fn (Blueprint $table) => $table->text('metadata')->nullable()->change());
        DB::table('audit_logs')->whereNotNull('metadata')->orderBy('id')->chunkById(100, function ($rows) {
            foreach ($rows as $row) {
                DB::table('audit_logs')->where('id', $row->id)->update(['metadata' => Crypt::encryptString($row->metadata)]);
            }
        });
    }

    public function down(): void
    {
        DB::table('audit_logs')->whereNotNull('metadata')->orderBy('id')->chunkById(100, function ($rows) {
            foreach ($rows as $row) {
                DB::table('audit_logs')->where('id', $row->id)->update(['metadata' => Crypt::decryptString($row->metadata)]);
            }
        });
        Schema::table('audit_logs', fn (Blueprint $table) => $table->json('metadata')->nullable()->change());
    }
};
