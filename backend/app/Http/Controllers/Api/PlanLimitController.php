<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AdSetting;
use App\Models\AdUnlock;
use App\Services\PlanLimitService;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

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
            'ad_free_access_hours' => $s?->ad_free_access_hours ?? 4,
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

    /** Starts one of the 2 ad slots needed for free access (duration set by an admin); returns a one-time token for freeAccessComplete(). */
    public function freeAccessStart(Request $request)
    {
        $data = $request->validate(['slot' => ['required', 'integer', 'in:1,2']]);
        if (! AdSetting::query()->first()?->is_enabled) {
            return response()->json(['message' => 'Ads are turned off.'], 403);
        }
        $claim = $request->user()->adFreeAccessClaims()->create([
            'token' => (string) Str::uuid(),
            'slot' => $data['slot'],
        ]);
        return ['token' => $claim->token];
    }

    /**
     * Marks a slot's ad as watched. Replaying the same token is a no-op, so a captured
     * claim call can't be resent to count twice. Once both slots are complete within the
     * same short window, grants free access for the admin-configured number of hours
     * (stacking on top of any time still remaining) and marks both claims redeemed so
     * they can't be reused to grant it again.
     *
     * NOTE: this only proves the client called this endpoint, not that the ad actually
     * played to completion. Real hardening needs AdMob Server-Side Verification (SSV),
     * configured in the AdMob console with a shared verifier key — that needs the project
     * owner's AdMob dashboard access to set up, so it's a follow-up. This is the
     * anti-replay guard for now.
     */
    public function freeAccessComplete(Request $request)
    {
        $data = $request->validate(['token' => ['required', 'uuid']]);
        $user = $request->user();
        $claim = $user->adFreeAccessClaims()->where('token', $data['token'])->first();
        abort_if(! $claim, 404, 'Unknown claim.');

        if (! $claim->completed_at) {
            $claim->update(['completed_at' => now()]);
        }

        $completed = $user->adFreeAccessClaims()
            ->whereNotNull('completed_at')
            ->where('completed_at', '>=', now()->subMinutes(30))
            ->where('redeemed', false)
            ->orderByDesc('completed_at')
            ->get()
            ->unique('slot');

        if ($completed->count() < 2) {
            return ['granted' => false, 'slots_completed' => $completed->count()];
        }

        $user->adFreeAccessClaims()->whereIn('id', $completed->pluck('id'))->update(['redeemed' => true]);
        $hours = AdSetting::query()->first()?->ad_free_access_hours ?? 4;
        $base = $user->ad_free_access_until?->isFuture() ? $user->ad_free_access_until : now();
        $user->update(['ad_free_access_until' => $base->copy()->addHours($hours)]);

        return ['granted' => true, 'ad_free_access_until' => $user->ad_free_access_until];
    }
}
