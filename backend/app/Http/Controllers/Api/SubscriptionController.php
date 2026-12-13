<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SubscriptionPlan;
use App\Models\SubscriptionPricing;
use Illuminate\Http\Request;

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
        $user = $request->user();
        $sub = $user->activeSubscription();
        return [
            'plan' => $user->planType(),
            'subscription' => $sub,
            // Only set when there's no real paid subscription — temporary access earned by watching ads.
            'ad_free_access_until' => ! $sub && $user->hasAdFreeAccess() ? $user->ad_free_access_until : null,
        ];
    }

    /**
     * Direct purchase is disabled until a payment gateway is integrated (Stripe, PayPro,
     * JazzCash...). Users request a plan instead — see requestPlan() — and an admin
     * activates it manually from the subscription requests queue.
     */
    public function subscribe(Request $request)
    {
        return response()->json(['message' => 'Direct purchase is not available yet. Please request a plan instead.'], 403);
    }

    /** Active, admin-configured plans a user can request (monthly/yearly/lifetime). */
    public function plans()
    {
        return SubscriptionPlan::where('is_active', true)->orderBy('sort_order')->orderBy('id')->get();
    }

    /** Submits a request for a plan; an admin reviews it and activates it manually after payment. */
    public function requestPlan(Request $request)
    {
        $data = $request->validate([
            'subscription_plan_id' => ['required', 'exists:subscription_plans,id'],
            'phone' => ['required', 'string', 'max:30'],
            'whatsapp' => ['required', 'string', 'max:30'],
            'message' => ['nullable', 'string', 'max:1000'],
        ]);
        $plan = SubscriptionPlan::where('is_active', true)->findOrFail($data['subscription_plan_id']);
        $user = $request->user();

        if ($user->activeSubscription()) {
            return response()->json(['message' => 'You already have an active subscription.'], 409);
        }
        if ($user->subscriptionRequests()->where('status', 'pending')->exists()) {
            return response()->json(['message' => 'You already have a pending request. We will contact you about it.'], 409);
        }

        $req = $user->subscriptionRequests()->create([
            'subscription_plan_id' => $plan->id,
            'plan_key' => $plan->key,
            'plan_name' => $plan->name,
            'price' => $plan->price,
            'currency' => $plan->currency,
            'phone' => $data['phone'],
            'whatsapp' => $data['whatsapp'],
            'message' => $data['message'] ?? null,
            'status' => 'pending',
        ]);

        return response()->json($req, 201);
    }

    /** The current user's own request history, most recent first. */
    public function myRequests(Request $request)
    {
        return $request->user()->subscriptionRequests()->latest('id')->get();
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
