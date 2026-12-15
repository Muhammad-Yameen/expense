<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('ad_settings', function (Blueprint $table) {
            $table->unsignedInteger('ad_free_access_hours')->default(4)->after('ad_unlock_amount');
        });
    }

    public function down(): void
    {
        Schema::table('ad_settings', function (Blueprint $table) {
            $table->dropColumn('ad_free_access_hours');
        });
    }
};
