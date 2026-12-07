<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ReferralEarning;
use App\Models\SubscriptionPricing;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class SubscriptionController extends Controller
{
    public static function pricingFor(?string $country): ?SubscriptionPricing
    {
        $active = SubscriptionPricing::where('is_active', true);
        return ($country ? (clone $active)->where('country_code', $country)->first() : null)
            ?? (clone $active)->where('country_code', 'DEFAULT')->first();
    }

    public function pricing(Request $request)
    {
        $p = self::pricingFor($request->user()->country);
        if (! $p) {
            return response()->json(['message' => 'No pricing has been set up yet.'], 404);
        }
        return $p->toArray() + [
            'yearly_savings_percent' => $p->monthly_price > 0 ? (int) round((1 - $p->yearly_price / ($p->monthly_price * 12)) * 100) : 0,
        ];
    }

    public function current(Request $request)
    {
        $sub = $request->user()->activeSubscription();
        return ['plan' => $sub?->billing_cycle ?? 'free', 'subscription' => $sub];
    }

    /**
     * Starts a plan. There is no payment gateway yet, so this activates the plan
     * directly. Connect a gateway (Stripe, PayPro, JazzCash...) here before launch.
     */
    public function subscribe(Request $request)
    {
        $data = $request->validate(['billing_cycle' => ['required', 'in:monthly,yearly']]);
        $user = $request->user();
        if ($user->activeSubscription()) {
            return response()->json(['message' => 'You already have an active subscription.'], 409);
        }
        $p = self::pricingFor($user->country);
        if (! $p) {
            return response()->json(['message' => 'No pricing is set up for your country.'], 404);
        }
        $monthly = $data['billing_cycle'] === 'monthly';
        $price = $monthly ? $p->monthly_price : $p->yearly_price;

        $sub = DB::transaction(function () use ($user, $data, $p, $price, $monthly) {
            $sub = $user->subscriptions()->create([
                'billing_cycle' => $data['billing_cycle'],
                'country_code' => $p->country_code,
                'currency' => $p->currency,
                'price' => $price,
                'status' => 'active',
                'started_at' => now(),
                'expires_at' => $monthly ? now()->addMonth() : now()->addYear(),
            ]);

            if ($user->used_referral_code) {
                $referrer = User::where('referral_code', $user->used_referral_code)->first();
                if ($referrer && $referrer->id !== $user->id) {
                    ReferralEarning::create([
                        'referrer_id' => $referrer->id,
                        'referred_user_id' => $user->id,
                        'subscription_id' => $sub->id,
                        'bonus_percent' => $p->referral_bonus_percent,
                        'subscription_price' => $price,
                        'bonus_amount' => round($price * $p->referral_bonus_percent / 100, 2),
                        'currency' => $p->currency,
                        'status' => 'pending',
                    ]);
                }
            }
            return $sub;
        });

        return response()->json($sub, 201);
    }

    public function cancel(Request $request)
    {
        $sub = $request->user()->activeSubscription();
        if (! $sub) {
            return response()->json(['message' => 'You have no active subscription.'], 404);
        }
        $sub->update(['status' => 'cancelled', 'cancelled_at' => now()]);
        return ['ok' => true];
    }
}
