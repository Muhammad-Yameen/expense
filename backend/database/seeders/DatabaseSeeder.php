<?php

namespace Database\Seeders;

use App\Models\AdSetting;
use App\Models\SeoSetting;
use App\Models\SubscriptionPricing;
use App\Models\User;
use App\Services\DefaultUserData;
use App\Services\PlanLimitService;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        PlanLimitService::ensureDefaults();
        $adSettings = AdSetting::query()->firstOrCreate([], ['is_enabled' => false, 'ad_unlock_amount' => 5]);
        // Google's official AdMob test ad unit ids (ca-app-pub-3940256099942544/...) — always
        // fill, not just when the setting is created, so a reseed keeps the ad units testable
        // until an admin sets real ones from AdsAdmin.
        $adSettings->fill([
            'admob_rewarded_ad_unit_id_ios' => 'ca-app-pub-3940256099942544/1712485313',
            'admob_rewarded_ad_unit_id_android' => 'ca-app-pub-3940256099942544/5224354917',
            'admob_banner_ad_unit_id_ios' => 'ca-app-pub-3940256099942544/2934735716',
            'admob_banner_ad_unit_id_android' => 'ca-app-pub-3940256099942544/6300978111',
            'admob_native_ad_unit_id_ios' => 'ca-app-pub-3940256099942544/3986624511',
            'admob_native_ad_unit_id_android' => 'ca-app-pub-3940256099942544/2247696110',
        ])->save();

        foreach ([
            ['DEFAULT', 'Everywhere else', 'USD', 4.99, 49.99],
            ['PK', 'Pakistan', 'PKR', 499, 4999],
            ['US', 'United States', 'USD', 4.99, 49.99],
            ['GB', 'United Kingdom', 'GBP', 3.99, 39.99],
            ['AE', 'United Arab Emirates', 'AED', 17.99, 179.99],
        ] as [$code, $name, $cur, $m, $y]) {
            SubscriptionPricing::firstOrCreate(['country_code' => $code], [
                'country_name' => $name, 'currency' => $cur, 'monthly_price' => $m, 'yearly_price' => $y,
                'referral_bonus_percent' => 10, 'is_active' => true,
            ]);
        }

        foreach ([
            'home' => ['Expense Manager — Track expenses, debts and salary', 'A calm, simple way to track daily expenses, money you owe or are owed, and your salary.'],
            'pricing' => ['Pricing — Expense Manager', 'Free to start. Upgrade for unlimited records.'],
            'about' => ['About — Expense Manager', 'Why we built a quiet, focused personal finance tool.'],
            'contact' => ['Contact — Expense Manager', 'Questions or feedback? Get in touch.'],
        ] as $key => [$title, $desc]) {
            SeoSetting::firstOrCreate(['page_key' => $key], ['page_title' => $title, 'meta_description' => $desc]);
        }

        // First admin account. Change the password straight after the first login.
        $admin = User::firstOrCreate(['email' => env('ADMIN_EMAIL', 'admin@example.com')], [
            'name' => 'Administrator',
            'password' => env('ADMIN_PASSWORD', 'ChangeMe123!'),
            'role' => User::ROLE_ADMIN,
            'referral_code' => DefaultUserData::referralCode(),
        ]);
        if ($admin->wasRecentlyCreated) {
            DefaultUserData::seed($admin);
        }

        if (app()->environment('local')) {
            $demo = User::firstOrCreate(['email' => 'demo@example.com'], [
                'name' => 'Demo User', 'password' => 'password123', 'role' => User::ROLE_USER,
                'referral_code' => DefaultUserData::referralCode(), 'country' => 'PK', 'default_currency' => 'PKR',
            ]);
            if ($demo->wasRecentlyCreated) {
                DefaultUserData::seed($demo);
                $cash = $demo->paymentSources()->where('type', 'cash')->first();
                $card = $demo->paymentSources()->where('type', 'credit_card')->first();
                $today = now();
                foreach ([
                    ['Groceries', 4500, 'Food', $cash], ['Fuel', 6000, 'Transport', $card], ['Electricity bill', 8200, 'Utilities', $cash],
                    ['Cinema', 2400, 'Entertainment', $card], ['Pharmacy', 1300, 'Health', $cash],
                ] as $i => [$d, $a, $c, $src]) {
                    $demo->expenses()->create([
                        'description' => $d, 'amount' => $a, 'currency' => 'PKR', 'category' => $c,
                        'date' => $today->copy()->subDays($i * 3)->format('Y-m-d'), 'payment_source_id' => $src->id,
                        'credit_card_settled' => $src->type !== 'credit_card',
                    ]);
                }
                $demo->incomeRecords()->create(['amount' => 15000, 'currency' => 'PKR', 'source' => 'Freelance', 'date' => $today->format('Y-m-d')]);
                $demo->debts()->create(['person_name' => 'Ali', 'type' => 'owed', 'amount' => 10000, 'returned_amount' => 4000, 'currency' => 'PKR', 'status' => 'partial', 'date' => $today->format('Y-m-d'), 'reason' => 'Lent for rent']);
                $demo->debts()->create(['person_name' => 'Sara', 'type' => 'owe', 'amount' => 50, 'returned_amount' => 0, 'currency' => 'USD', 'status' => 'pending', 'date' => $today->format('Y-m-d')]);
                $demo->salaryRecords()->create(['month' => $today->format('Y-m'), 'expected_amount' => 150000, 'received_amount' => 100000, 'currency' => 'PKR', 'status' => 'partial']);
            }
        }
    }
}
