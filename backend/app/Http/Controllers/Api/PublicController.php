<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ContactSubmission;
use App\Models\SeoSetting;
use App\Models\SubscriptionPricing;
use Illuminate\Http\Request;

class PublicController extends Controller
{
    public function pricing()
    {
        return SubscriptionPricing::where('is_active', true)->orderBy('country_name')
            ->get(['id', 'country_code', 'country_name', 'currency', 'monthly_price', 'yearly_price', 'referral_bonus_percent']);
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
