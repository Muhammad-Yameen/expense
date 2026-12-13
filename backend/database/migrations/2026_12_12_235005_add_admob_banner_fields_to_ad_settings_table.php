<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('ad_settings', function (Blueprint $table) {
            $table->string('admob_banner_ad_unit_id_ios')->nullable()->after('admob_rewarded_ad_unit_id_android');
            $table->string('admob_banner_ad_unit_id_android')->nullable()->after('admob_banner_ad_unit_id_ios');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('ad_settings', function (Blueprint $table) {
            $table->dropColumn(['admob_banner_ad_unit_id_ios', 'admob_banner_ad_unit_id_android']);
        });
    }
};
