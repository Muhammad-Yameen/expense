<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AppLinkSetting;
use App\Models\ContactSubmission;
use App\Models\GoogleAuthSetting;
use App\Models\PaymentContactSetting;
use App\Models\SeoSetting;
use App\Models\SubscriptionPricing;
use Illuminate\Http\Request;

class PublicController extends Controller
{
    /** Whether to show "Continue with Google" on the mobile app's login screen, and which client IDs to use. */
    public function googleAuthConfig()
    {
        $s = GoogleAuthSetting::query()->first();
        return [
            'enabled' => (bool) $s?->is_enabled,
            'web_client_id' => $s?->web_client_id,
            'ios_client_id' => $s?->ios_client_id,
            'android_client_id' => $s?->android_client_id,
        ];
    }

    /** Store links for the mobile app's "share" and "update available" prompts. */
    public function appLinks()
    {
        $s = AppLinkSetting::query()->first();
        return [
            'ios_link' => $s?->ios_link,
            'android_link' => $s?->android_link,
        ];
    }

    public function pricing()
    {
        return SubscriptionPricing::where('is_active', true)->orderBy('country_name')
            ->get(['id', 'country_code', 'country_name', 'currency', 'monthly_price', 'yearly_price', 'referral_bonus_percent']);
    }

    /** How the mobile app's "request a plan" screen tells the user to reach us / pay. */
    public function paymentContactSettings()
    {
        $s = PaymentContactSetting::query()->first();
        return [
            'phone' => $s?->phone,
            'whatsapp' => $s?->whatsapp,
            'email' => $s?->email,
            'payment_instructions' => $s?->payment_instructions,
            'bank_details' => $s?->bank_details,
            'payment_link' => $s?->payment_link,
            'request_message' => $s?->request_message,
        ];
    }

    public function seo(string $pageKey)
    {
        return SeoSetting::where('page_key', $pageKey)->firstOrFail();
    }

    public function contact(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255'],
            'subject' => ['required', 'string', 'max:500'],
            'message' => ['required', 'string', 'max:5000'],
        ]);
        ContactSubmission::create($data + ['status' => 'new']);
        return response()->json(['ok' => true, 'message' => 'Thanks! We will get back to you soon.'], 201);
    }
}
