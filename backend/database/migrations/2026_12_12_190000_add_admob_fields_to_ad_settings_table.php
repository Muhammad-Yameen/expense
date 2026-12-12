<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('ad_settings', function (Blueprint $table) {
            $table->string('admob_rewarded_ad_unit_id_ios')->nullable()->after('ad_unlock_amount');
            $table->string('admob_rewarded_ad_unit_id_android')->nullable()->after('admob_rewarded_ad_unit_id_ios');
        });
    }

    public function down(): void
    {
        Schema::table('ad_settings', function (Blueprint $table) {
            $table->dropColumn(['admob_rewarded_ad_unit_id_ios', 'admob_rewarded_ad_unit_id_android']);
        });
    }
};
