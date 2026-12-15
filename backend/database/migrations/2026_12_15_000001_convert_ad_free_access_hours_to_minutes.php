<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('ad_settings', function (Blueprint $table) {
            $table->renameColumn('ad_free_access_hours', 'ad_free_access_minutes');
        });

        DB::table('ad_settings')->update(['ad_free_access_minutes' => DB::raw('ad_free_access_minutes * 60')]);
    }

    public function down(): void
    {
        DB::table('ad_settings')->update(['ad_free_access_minutes' => DB::raw('ad_free_access_minutes / 60')]);

        Schema::table('ad_settings', function (Blueprint $table) {
            $table->renameColumn('ad_free_access_minutes', 'ad_free_access_hours');
        });
    }
};
