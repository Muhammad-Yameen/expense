<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Switches the (singleton) ad_settings row to Google's official AdMob test ad unit ids, so
 * rewarded/banner/native ads actually serve test creatives on a dev build without needing
 * approved production ad units yet. An admin replaces these with real ones from AdsAdmin
 * once the AdMob account is approved — this is a one-time data fix, not a schema change.
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::table('ad_settings')->update([
            'admob_rewarded_ad_unit_id_ios' => 'ca-app-pub-3940256099942544/1712485313',
            'admob_rewarded_ad_unit_id_android' => 'ca-app-pub-3940256099942544/5224354917',
            'admob_banner_ad_unit_id_ios' => 'ca-app-pub-3940256099942544/2934735716',
            'admob_banner_ad_unit_id_android' => 'ca-app-pub-3940256099942544/6300978111',
            'admob_native_ad_unit_id_ios' => 'ca-app-pub-3940256099942544/3986624511',
            'admob_native_ad_unit_id_android' => 'ca-app-pub-3940256099942544/2247696110',
        ]);
    }

    public function down(): void
    {
        // Not reversible — the real ad unit ids this overwrote aren't known.
    }
};
