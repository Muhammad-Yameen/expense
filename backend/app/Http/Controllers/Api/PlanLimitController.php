<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AdSetting;
use App\Models\AdUnlock;
use App\Services\PlanLimitService;
use Illuminate\Http\Request;

class PlanLimitController extends Controller
{
    public function index(Request $request, PlanLimitService $limits)
    {
        return $limits->all($request->user());
    }

    public function config()
    {
        $s = AdSetting::query()->first();
        return [
            'ads_enabled' => (bool) $s?->is_enabled,
            'google_ads_client_id' => $s?->google_ads_client_id,
            'google_ads_slot_id' => $s?->google_ads_slot_id,
            'ad_unlock_amount' => $s?->ad_unlock_amount ?? 5,
            'admob_rewarded_ad_unit_id_ios' => $s?->admob_rewarded_ad_unit_id_ios,
            'admob_rewarded_ad_unit_id_android' => $s?->admob_rewarded_ad_unit_id_android,
            'admob_banner_ad_unit_id_ios' => $s?->admob_banner_ad_unit_id_ios,
            'admob_banner_ad_unit_id_android' => $s?->admob_banner_ad_unit_id_android,
            'admob_native_ad_unit_id_ios' => $s?->admob_native_ad_unit_id_ios,
            'admob_native_ad_unit_id_android' => $s?->admob_native_ad_unit_id_android,
        ];
    }

    /** Grant extra free-plan slots after the user watches an ad. */
    public function adUnlock(Request $request, string $module)
    {
        abort_unless(in_array($module, PlanLimitService::MODULES, true), 422, 'Invalid module.');
        $settings = AdSetting::query()->first();
        if (! $settings?->is_enabled) {
            return response()->json(['message' => 'Ad unlocks are turned off.'], 403);
        }
        $user = $request->user();
        if ($user->planType() !== 'free') {
            return response()->json(['message' => 'Ad unlocks are only for the free plan.'], 400);
        }
        $amount = $settings->ad_unlock_amount;
        $unlock = AdUnlock::firstOrCreate(['user_id' => $user->id, 'module' => $module]);
        $unlock->increment('credits_remaining', $amount);
        $unlock->increment('total_earned', $amount);

        return ['ok' => true, 'credits_granted' => $amount];
    }
}
