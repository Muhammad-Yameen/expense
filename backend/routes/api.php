<?php

use App\Http\Controllers\Api\Admin\AdminController;
use App\Http\Controllers\Api\AppRatingController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\DebtController;
use App\Http\Controllers\Api\ExpenseController;
use App\Http\Controllers\Api\IncomeController;
use App\Http\Controllers\Api\PaymentSourceController;
use App\Http\Controllers\Api\PlanLimitController;
use App\Http\Controllers\Api\PolicyController;
use App\Http\Controllers\Api\ProfileController;
use App\Http\Controllers\Api\PublicController;
use App\Http\Controllers\Api\PushTokenController;
use App\Http\Controllers\Api\ReceiptScanController;
use App\Http\Controllers\Api\SalaryController;
use App\Http\Controllers\Api\SubscriptionController;
use App\Http\Controllers\Api\SyncController;
use Illuminate\Support\Facades\Route;

Route::get('/health', fn () => ['status' => 'ok']);

// ── Public website ────────────────────────────────────────────────────────
Route::prefix('public')->group(function () {
    Route::get('/google-auth-config', [PublicController::class, 'googleAuthConfig']);
    Route::get('/app-links', [PublicController::class, 'appLinks']);
    Route::get('/payment-contact', [PublicController::class, 'paymentContactSettings']);
    Route::get('/pricing', [PublicController::class, 'pricing']);
    Route::get('/seo/{pageKey}', [PublicController::class, 'seo']);
    Route::post('/contact', [PublicController::class, 'contact'])->middleware('throttle:5,1');

    // Public counterparts of the authenticated /ads/config, /receipts/scan-config and
    // /plan-limits below — same admin-configured settings, nothing user-specific or secret in
    // them (AdMob unit ids ship inside the client bundle regardless), so safe with no token.
    // These are additions, not replacements: the authenticated routes are untouched and every
    // existing signed-in call site keeps hitting those exactly as before. publicLimits() omits
    // the per-user `current`/`adCreditsRemaining` fields that only make sense for one account.
    Route::get('/ads/config', [PlanLimitController::class, 'config']);
    Route::get('/receipts/scan-config', [ReceiptScanController::class, 'config']);
    Route::get('/plan-limits', [PlanLimitController::class, 'publicLimits']);

    // Legal documents (Privacy Policy, Terms and Conditions, etc.) — content lives in
    // config/policies.php, no admin UI or database table. Read by both the web footer/legal
    // pages and the mobile app's "Legal & Policies" settings section.
    Route::get('/policies', [PolicyController::class, 'index']);
    Route::get('/policies/{slug}', [PolicyController::class, 'show']);
});

// ── Auth ──────────────────────────────────────────────────────────────────
Route::prefix('auth')->group(function () {
    Route::middleware('throttle:10,1')->group(function () {
        Route::post('/register', [AuthController::class, 'register']);
        Route::post('/login', [AuthController::class, 'login']);
        Route::post('/google', [AuthController::class, 'googleLogin']);
        Route::post('/forgot-password', [AuthController::class, 'forgotPassword']);
        Route::post('/reset-password', [AuthController::class, 'resetPassword']);
    });
    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/me', [AuthController::class, 'me']);
        Route::post('/logout', [AuthController::class, 'logout']);
    });
});

// ── Signed-in users ───────────────────────────────────────────────────────
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/profile', [ProfileController::class, 'show']);
    Route::patch('/profile', [ProfileController::class, 'update']);
    Route::put('/profile/password', [ProfileController::class, 'changePassword']);
    Route::delete('/profile', [ProfileController::class, 'destroy']);
    Route::get('/profile/referrals', [ProfileController::class, 'referrals']);

    Route::post('/push-token', [PushTokenController::class, 'store']);
    Route::delete('/push-token', [PushTokenController::class, 'destroy']);
    Route::post('/push-token/test', [PushTokenController::class, 'test']);

    Route::post('/ratings', [AppRatingController::class, 'store']);

    Route::get('/dashboard/summary', [DashboardController::class, 'summary']);
    Route::get('/dashboard/expense-by-category', [DashboardController::class, 'expenseByCategory']);
    Route::get('/dashboard/monthly-trend', [DashboardController::class, 'monthlyTrend']);
    Route::get('/dashboard/salary-history', [DashboardController::class, 'salaryHistory']);

    Route::apiResource('categories', CategoryController::class)->except('show');
    Route::apiResource('payment-sources', PaymentSourceController::class);
    Route::post('/payment-sources/{paymentSource}/settle', [PaymentSourceController::class, 'settle']);
    Route::apiResource('expenses', ExpenseController::class);
    Route::get('/receipts/scan-config', [ReceiptScanController::class, 'config']);
    Route::post('/receipts/scan', [ReceiptScanController::class, 'scan'])->middleware('throttle:20,1');
    Route::apiResource('income', IncomeController::class)->except('show')->parameters(['income' => 'income']);
    Route::apiResource('debts', DebtController::class);
    Route::post('/debts/{debt}/settle', [DebtController::class, 'settle']);
    Route::post('/debts/{debt}/return', [DebtController::class, 'recordReturn']);
    Route::get('/debts/{debt}/repayments', [DebtController::class, 'repayments']);
    Route::apiResource('salary', SalaryController::class)->parameters(['salary' => 'salary']);
    Route::post('/salary/{salary}/payment', [SalaryController::class, 'addPayment']);

    // ── Mobile offline-first sync (the mobile app's local SQLite mirror is the primary store) ──
    Route::get('/sync/{module}', [SyncController::class, 'pull'])->where('module', 'categories|payment_sources|expenses|income_records|debts|salary_records');
    Route::post('/sync/{module}/push', [SyncController::class, 'push'])->where('module', 'categories|payment_sources|expenses|income_records|debts|salary_records');

    Route::get('/subscriptions/pricing', [SubscriptionController::class, 'pricing']);
    Route::get('/subscriptions/current', [SubscriptionController::class, 'current']);
    Route::post('/subscriptions/subscribe', [SubscriptionController::class, 'subscribe']);
    Route::post('/subscriptions/cancel', [SubscriptionController::class, 'cancel']);
    Route::get('/subscription-plans', [SubscriptionController::class, 'plans']);
    Route::post('/subscription-requests', [SubscriptionController::class, 'requestPlan']);
    Route::get('/subscription-requests', [SubscriptionController::class, 'myRequests']);

    Route::get('/plan-limits', [PlanLimitController::class, 'index']);
    Route::get('/ads/config', [PlanLimitController::class, 'config']);
    Route::post('/ads/unlock/{module}', [PlanLimitController::class, 'adUnlock']);
    Route::post('/ads/free-access/start', [PlanLimitController::class, 'freeAccessStart']);
    Route::post('/ads/free-access/complete', [PlanLimitController::class, 'freeAccessComplete']);

    // ── Admin only ────────────────────────────────────────────────────────
    Route::middleware('admin')->prefix('admin')->controller(AdminController::class)->group(function () {
        Route::get('/stats', 'stats');
        Route::get('/users', 'users');
        Route::patch('/users/{user}', 'updateUser');
        Route::delete('/users/{user}', 'deleteUser');
        Route::get('/subscriptions', 'subscriptions');
        Route::post('/subscriptions/{subscription}/cancel', 'cancelSubscription');
        Route::put('/subscriptions/{subscription}/extend', 'extendSubscription');
        Route::get('/subscription-plans', 'subscriptionPlans');
        Route::post('/subscription-plans', 'storeSubscriptionPlan');
        Route::put('/subscription-plans/{subscriptionPlan}', 'updateSubscriptionPlan');
        Route::delete('/subscription-plans/{subscriptionPlan}', 'deleteSubscriptionPlan');
        Route::get('/subscription-requests', 'subscriptionRequests');
        Route::patch('/subscription-requests/{subscriptionRequest}', 'updateSubscriptionRequest');
        Route::post('/subscription-requests/{subscriptionRequest}/activate', 'activateSubscriptionRequest');
        Route::get('/payment-contact-settings', 'paymentContactSettings');
        Route::put('/payment-contact-settings', 'updatePaymentContactSettings');
        Route::get('/pricing', 'pricing');
        Route::post('/pricing', 'storePricing');
        Route::put('/pricing/{pricing}', 'updatePricing');
        Route::delete('/pricing/{pricing}', 'deletePricing');
        Route::get('/referrals', 'referrals');
        Route::patch('/referrals/{referral}', 'updateReferral');
        Route::get('/seo', 'seo');
        Route::put('/seo/{pageKey}', 'upsertSeo');
        Route::get('/contacts', 'contacts');
        Route::patch('/contacts/{contact}', 'updateContact');
        Route::delete('/contacts/{contact}', 'deleteContact');
        Route::get('/ratings', 'ratings');
        Route::delete('/ratings/{rating}', 'deleteRating');
        Route::get('/plan-limits', 'planLimits');
        Route::put('/plan-limits', 'updatePlanLimits');
        Route::get('/ad-settings', 'adSettings');
        Route::put('/ad-settings', 'updateAdSettings');
        Route::get('/ocr-settings', 'ocrSettings');
        Route::put('/ocr-settings', 'updateOcrSettings');
        Route::get('/google-auth-settings', 'googleAuthSettings');
        Route::put('/google-auth-settings', 'updateGoogleAuthSettings');
        Route::get('/app-link-settings', 'appLinkSettings');
        Route::put('/app-link-settings', 'updateAppLinkSettings');
    });
});
