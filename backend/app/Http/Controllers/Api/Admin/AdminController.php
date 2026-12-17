<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdSetting;
use App\Models\AppLinkSetting;
use App\Models\AppRating;
use App\Models\ContactSubmission;
use App\Models\Expense;
use App\Models\GoogleAuthSetting;
use App\Models\OcrSetting;
use App\Models\PaymentContactSetting;
use App\Models\PlanLimit;
use App\Models\ReferralEarning;
use App\Models\SeoSetting;
use App\Models\SubscriptionPlan;
use App\Models\SubscriptionPricing;
use App\Models\SubscriptionRequest;
use App\Models\User;
use App\Models\UserSubscription;
use App\Services\PlanLimitService;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** Every route here sits behind the 'admin' middleware. */
class AdminController extends Controller
{
    // ── Overview ────────────────────────────────────────────────────────
    public function stats()
    {
        $signups = [];
        for ($i = 5; $i >= 0; $i--) {
            $start = now()->startOfMonth()->subMonths($i);
            $signups[] = [
                'month' => $start->format('Y-m'),
                'users' => User::whereBetween('created_at', [$start, $start->copy()->endOfMonth()])->count(),
            ];
        }

        return [
            'total_users' => User::count(),
            'total_admins' => User::where('role', User::ROLE_ADMIN)->count(),
            'new_users_this_month' => User::where('created_at', '>=', now()->startOfMonth())->count(),
            'active_subscriptions' => UserSubscription::where('status', 'active')->where('expires_at', '>', now())->count(),
            'total_subscriptions' => UserSubscription::count(),
            'revenue_by_currency' => UserSubscription::selectRaw('currency, SUM(price) as total')->groupBy('currency')->get()
                ->map(fn ($r) => ['currency' => $r->currency, 'total' => round((float) $r->total, 2)]),
            'total_referrals' => ReferralEarning::count(),
            'pending_referral_payouts' => ReferralEarning::where('status', 'pending')->count(),
            'new_contact_messages' => ContactSubmission::where('status', 'new')->count(),
            'total_ratings' => AppRating::count(),
            'average_rating' => round((float) AppRating::avg('rating'), 2),
            'total_expenses_logged' => Expense::count(),
            'signups_by_month' => $signups,
            'recent_subscriptions' => UserSubscription::with('user:id,name,email')->latest('id')->limit(5)->get(),
            'recent_users' => User::latest('id')->limit(5)->get(['id', 'name', 'email', 'role', 'created_at']),
        ];
    }

    // ── Users ───────────────────────────────────────────────────────────
    public function users(Request $request)
    {
        $q = User::query()->withCount('expenses');
        if ($s = $request->input('search')) {
            $q->where(fn ($w) => $w->where('name', 'like', "%$s%")->orWhere('email', 'like', "%$s%"));
        }
        if ($r = $request->input('role')) {
            $q->where('role', $r);
        }
        return $q->latest('id')->paginate(20)->through(function (User $u) {
            $sub = $u->subscriptions()->latest('id')->first();
            return $u->toArray() + ['subscription' => $sub];
        });
    }

    public function updateUser(Request $request, User $user)
    {
        $data = $request->validate([
            'role' => ['sometimes', Rule::in([User::ROLE_ADMIN, User::ROLE_USER])],
            'name' => ['sometimes', 'string', 'max:255'],
        ]);
        if (($data['role'] ?? null) === User::ROLE_USER && $user->id === $request->user()->id) {
            return response()->json(['message' => 'You cannot remove your own admin access.'], 403);
        }
        $user->update($data);
        return $user;
    }

    public function deleteUser(Request $request, User $user)
    {
        if ($user->id === $request->user()->id) {
            return response()->json(['message' => 'You cannot delete your own account here.'], 403);
        }
        $user->delete();
        return response()->noContent();
    }

    // ── Subscriptions ───────────────────────────────────────────────────
    public function subscriptions(Request $request)
    {
        $q = UserSubscription::with('user:id,name,email')->latest('id');
        if ($s = $request->input('status')) {
            $q->where('status', $s);
        }
        if ($u = $request->input('user_id')) {
            $q->where('user_id', $u);
        }
        return $q->paginate(20);
    }

    public function cancelSubscription(UserSubscription $subscription)
    {
        if ($subscription->status !== 'active') {
            return response()->json(['message' => 'Only active subscriptions can be cancelled.'], 400);
        }
        $subscription->update(['status' => 'cancelled', 'cancelled_at' => now()]);
        return $subscription;
    }

    public function extendSubscription(Request $request, UserSubscription $subscription)
    {
        $data = $request->validate(['expires_at' => ['required', 'date']]);
        $subscription->update(['expires_at' => $data['expires_at'], 'status' => 'active']);
        return $subscription;
    }

    // ── Pricing ─────────────────────────────────────────────────────────
    public function pricing()
    {
        return SubscriptionPricing::orderBy('country_name')->get();
    }

    public function storePricing(Request $request)
    {
        return response()->json(SubscriptionPricing::create($request->validate($this->pricingRules())), 201);
    }

    public function updatePricing(Request $request, SubscriptionPricing $pricing)
    {
        $pricing->update($request->validate($this->pricingRules(true)));
        return $pricing;
    }

    public function deletePricing(SubscriptionPricing $pricing)
    {
        $pricing->delete();
        return response()->noContent();
    }

    private function pricingRules(bool $partial = false): array
    {
        $req = $partial ? 'sometimes' : 'required';
        return [
            'country_code' => [$req, 'string', 'max:10'],
            'country_name' => [$req, 'string', 'max:100'],
            'currency' => [$req, 'string', 'max:10'],
            'monthly_price' => [$req, 'numeric', 'min:0'],
            'yearly_price' => [$req, 'numeric', 'min:0'],
            'referral_bonus_percent' => ['sometimes', 'integer', 'between:0,100'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }

    // ── Referrals ───────────────────────────────────────────────────────
    public function referrals()
    {
        return ReferralEarning::with(['referrer:id,name,email', 'referredUser:id,name,email'])->latest('id')->paginate(20);
    }

    public function updateReferral(Request $request, ReferralEarning $referral)
    {
        $referral->update($request->validate(['status' => ['required', 'in:pending,paid,cancelled']]));
        return $referral;
    }

    // ── SEO ─────────────────────────────────────────────────────────────
    public function seo()
    {
        return SeoSetting::orderBy('page_key')->get();
    }

    public function upsertSeo(Request $request, string $pageKey)
    {
        $data = $request->validate([
            'page_title' => ['required', 'string', 'max:255'],
            'meta_description' => ['nullable', 'string', 'max:1000'],
            'meta_keywords' => ['nullable', 'string', 'max:1000'],
            'og_title' => ['nullable', 'string', 'max:255'],
            'og_description' => ['nullable', 'string', 'max:1000'],
            'og_image' => ['nullable', 'url', 'max:500'],
        ]);
        return SeoSetting::updateOrCreate(['page_key' => $pageKey], $data);
    }

    // ── Contact messages ────────────────────────────────────────────────
    public function contacts(Request $request)
    {
        $q = ContactSubmission::latest('id');
        if ($s = $request->input('status')) {
            $q->where('status', $s);
        }
        return $q->paginate(20);
    }

    public function updateContact(Request $request, ContactSubmission $contact)
    {
        $contact->update($request->validate(['status' => ['required', 'in:new,read,replied']]));
        return $contact;
    }

    public function deleteContact(ContactSubmission $contact)
    {
        $contact->delete();
        return response()->noContent();
    }

    // ── App ratings ─────────────────────────────────────────────────────
    public function ratings(Request $request)
    {
        $q = AppRating::with('user:id,name,email')->latest('id');
        if ($rating = $request->input('rating')) {
            $q->where('rating', $rating);
        }
        return $q->paginate(20);
    }

    public function deleteRating(AppRating $rating)
    {
        $rating->delete();
        return response()->noContent();
    }

    // ── Plan limits ─────────────────────────────────────────────────────
    public function planLimits()
    {
        PlanLimitService::ensureDefaults();
        return PlanLimit::orderBy('plan_type')->orderBy('module')->get();
    }

    public function updatePlanLimits(Request $request)
    {
        $data = $request->validate([
            'limits' => ['required', 'array'],
            'limits.*.module' => ['required', Rule::in(PlanLimitService::MODULES)],
            'limits.*.plan_type' => ['required', Rule::in(PlanLimitService::PLAN_TYPES)],
            'limits.*.max_records' => ['nullable', 'integer', 'min:0'],
            'limits.*.is_premium' => ['sometimes', 'boolean'],
        ]);
        foreach ($data['limits'] as $row) {
            PlanLimit::updateOrCreate(
                ['module' => $row['module'], 'plan_type' => $row['plan_type']],
                ['max_records' => $row['max_records'] ?? null] + (isset($row['is_premium']) ? ['is_premium' => $row['is_premium']] : [])
            );
        }
        return $this->planLimits();
    }

    // ── Ads ─────────────────────────────────────────────────────────────
    public function adSettings()
    {
        return AdSetting::query()->firstOrCreate([], ['is_enabled' => false, 'ad_unlock_amount' => 5, 'ad_free_access_minutes' => 240]);
    }

    public function updateAdSettings(Request $request)
    {
        $data = $request->validate([
            'is_enabled' => ['sometimes', 'boolean'],
            'google_ads_client_id' => ['nullable', 'string', 'max:255'],
            'google_ads_slot_id' => ['nullable', 'string', 'max:255'],
            'ad_unlock_amount' => ['sometimes', 'integer', 'between:1,1000'],
            'ad_free_access_minutes' => ['sometimes', 'integer', 'between:1,10080'],
            'admob_rewarded_ad_unit_id_ios' => ['nullable', 'string', 'max:255'],
            'admob_rewarded_ad_unit_id_android' => ['nullable', 'string', 'max:255'],
            'admob_banner_ad_unit_id_ios' => ['nullable', 'string', 'max:255'],
            'admob_banner_ad_unit_id_android' => ['nullable', 'string', 'max:255'],
            'admob_native_ad_unit_id_ios' => ['nullable', 'string', 'max:255'],
            'admob_native_ad_unit_id_android' => ['nullable', 'string', 'max:255'],
        ]);
        $s = $this->adSettings();
        $s->update($data);
        return $s;
    }

    // ── Receipt scan (OCR) ────────────────────────────────────────────────
    public function ocrSettings()
    {
        return OcrSetting::query()->firstOrCreate([], ['api_key' => null]);
    }

    public function updateOcrSettings(Request $request)
    {
        $data = $request->validate([
            'api_key' => ['nullable', 'string', 'max:255'],
        ]);
        $s = $this->ocrSettings();
        $s->update($data);
        return $s;
    }

    // ── Google login ──────────────────────────────────────────────────────
    public function googleAuthSettings()
    {
        return GoogleAuthSetting::query()->firstOrCreate([], ['is_enabled' => false]);
    }

    public function updateGoogleAuthSettings(Request $request)
    {
        $data = $request->validate([
            'is_enabled' => ['sometimes', 'boolean'],
            'web_client_id' => ['nullable', 'string', 'max:255'],
            'ios_client_id' => ['nullable', 'string', 'max:255'],
            'android_client_id' => ['nullable', 'string', 'max:255'],
        ]);
        $s = $this->googleAuthSettings();
        $s->update($data);
        return $s;
    }

    // ── App store / play store links ───────────────────────────────────
    public function appLinkSettings()
    {
        return AppLinkSetting::query()->firstOrCreate([], ['ios_link' => null, 'android_link' => null]);
    }

    public function updateAppLinkSettings(Request $request)
    {
        $data = $request->validate([
            'ios_link' => ['nullable', 'url', 'max:500'],
            'android_link' => ['nullable', 'url', 'max:500'],
        ]);
        $s = $this->appLinkSettings();
        $s->update($data);
        return $s;
    }

    // ── Subscription plans ────────────────────────────────────────────────
    public function subscriptionPlans()
    {
        SubscriptionPlan::ensureDefaults();
        return SubscriptionPlan::orderBy('sort_order')->orderBy('id')->get();
    }

    public function storeSubscriptionPlan(Request $request)
    {
        return response()->json(SubscriptionPlan::create($request->validate($this->subscriptionPlanRules())), 201);
    }

    public function updateSubscriptionPlan(Request $request, SubscriptionPlan $subscriptionPlan)
    {
        $subscriptionPlan->update($request->validate($this->subscriptionPlanRules(true, $subscriptionPlan->id)));
        return $subscriptionPlan;
    }

    public function deleteSubscriptionPlan(SubscriptionPlan $subscriptionPlan)
    {
        $subscriptionPlan->delete();
        return response()->noContent();
    }

    private function subscriptionPlanRules(bool $partial = false, ?int $ignoreId = null): array
    {
        $req = $partial ? 'sometimes' : 'required';
        $keyUnique = Rule::unique('subscription_plans', 'key');
        if ($ignoreId) {
            $keyUnique = $keyUnique->ignore($ignoreId);
        }
        return [
            'key' => [$req, Rule::in(['monthly', 'yearly', 'lifetime']), $keyUnique],
            'name' => [$req, 'string', 'max:255'],
            'price' => [$req, 'numeric', 'min:0'],
            'currency' => [$req, 'string', 'max:10'],
            'duration_days' => ['nullable', 'integer', 'min:1'],
            'is_active' => ['sometimes', 'boolean'],
            'features' => ['nullable', 'array'],
            'features.*' => ['string', 'max:255'],
            'sort_order' => ['sometimes', 'integer', 'min:0'],
        ];
    }

    // ── Subscription requests ───────────────────────────────────────────────
    public function subscriptionRequests(Request $request)
    {
        $q = SubscriptionRequest::with(['user:id,name,email,mobile_number', 'userSubscription'])->latest('id');
        if ($s = $request->input('status')) {
            $q->where('status', $s);
        }
        return $q->paginate(20);
    }

    public function updateSubscriptionRequest(Request $request, SubscriptionRequest $subscriptionRequest)
    {
        $data = $request->validate([
            'status' => ['sometimes', Rule::in(['pending', 'approved', 'rejected'])],
            'admin_notes' => ['sometimes', 'nullable', 'string', 'max:2000'],
            'payment_method' => ['sometimes', 'nullable', 'string', 'max:255'],
            'payment_reference' => ['sometimes', 'nullable', 'string', 'max:255'],
        ]);
        $subscriptionRequest->update($data);
        return $subscriptionRequest;
    }

    /** Creates the real subscription and marks the request as activated. The one place that happens. */
    public function activateSubscriptionRequest(Request $request, SubscriptionRequest $subscriptionRequest)
    {
        if ($subscriptionRequest->status === 'activated') {
            return response()->json(['message' => 'This request has already been activated.'], 409);
        }
        $data = $request->validate([
            'started_at' => ['nullable', 'date'],
            'expires_at' => ['nullable', 'date'],
            'payment_method' => ['nullable', 'string', 'max:255'],
            'payment_reference' => ['nullable', 'string', 'max:255'],
        ]);

        $started = $data['started_at'] ?? now();
        if (! empty($data['expires_at'])) {
            $expires = $data['expires_at'];
        } elseif ($subscriptionRequest->plan_key === 'lifetime') {
            $expires = UserSubscription::lifetimeExpiry();
        } else {
            $days = $subscriptionRequest->plan?->duration_days ?? ($subscriptionRequest->plan_key === 'yearly' ? 365 : 30);
            $expires = \Illuminate\Support\Carbon::parse($started)->addDays($days);
        }

        $user = $subscriptionRequest->user;
        $sub = $user->subscriptions()->create([
            'billing_cycle' => $subscriptionRequest->plan_key,
            'country_code' => 'DEFAULT',
            'currency' => $subscriptionRequest->currency,
            'price' => $subscriptionRequest->price,
            'status' => 'active',
            'started_at' => $started,
            'expires_at' => $expires,
        ]);

        // Referral bonus goes to the referrer once the referred user's subscription is activated.
        // The percentage comes from the user's country pricing; the amount is denominated in
        // whatever the activated plan itself charges, since plans aren't priced per-country.
        if ($user->used_referral_code) {
            $referrer = User::where('referral_code', $user->used_referral_code)->first();
            $pricing = \App\Http\Controllers\Api\SubscriptionController::pricingFor($user->country);
            if ($referrer && $referrer->id !== $user->id && $pricing) {
                ReferralEarning::create([
                    'referrer_id' => $referrer->id,
                    'referred_user_id' => $user->id,
                    'subscription_id' => $sub->id,
                    'bonus_percent' => $pricing->referral_bonus_percent,
                    'subscription_price' => $subscriptionRequest->price,
                    'bonus_amount' => round($subscriptionRequest->price * $pricing->referral_bonus_percent / 100, 2),
                    'currency' => $subscriptionRequest->currency,
                    'status' => 'pending',
                ]);
            }
        }

        $subscriptionRequest->update([
            'status' => 'activated',
            'activated_at' => now(),
            'user_subscription_id' => $sub->id,
            'payment_method' => $data['payment_method'] ?? $subscriptionRequest->payment_method,
            'payment_reference' => $data['payment_reference'] ?? $subscriptionRequest->payment_reference,
        ]);

        return $subscriptionRequest->fresh(['userSubscription']);
    }

    // ── Payment contact settings ────────────────────────────────────────────
    public function paymentContactSettings()
    {
        return PaymentContactSetting::query()->firstOrCreate([], []);
    }

    public function updatePaymentContactSettings(Request $request)
    {
        $data = $request->validate([
            'phone' => ['nullable', 'string', 'max:50'],
            'whatsapp' => ['nullable', 'string', 'max:50'],
            'email' => ['nullable', 'email', 'max:255'],
            'payment_instructions' => ['nullable', 'string', 'max:5000'],
            'bank_details' => ['nullable', 'string', 'max:5000'],
            'payment_link' => ['nullable', 'url', 'max:500'],
            'request_message' => ['nullable', 'string', 'max:2000'],
        ]);
        $s = $this->paymentContactSettings();
        $s->update($data);
        return $s;
    }
}
