<?php

namespace App\Services;

use App\Models\AdSetting;
use App\Models\AdUnlock;
use App\Models\PlanLimit;
use App\Models\User;

/**
 * Free-plan record limits per module, with extra slots earned by watching ads.
 */
class PlanLimitService
{
    public const MODULES = ['expenses', 'debts', 'salary', 'categories', 'income', 'payment_sources'];
    public const PLAN_TYPES = ['free', 'monthly', 'yearly', 'lifetime'];

    public const DEFAULT_FREE_LIMITS = ['expenses' => 10, 'debts' => 5, 'salary' => 3, 'categories' => 10, 'income' => 10, 'payment_sources' => 10];

    /** Idempotent per (module, plan_type): safe to call again after MODULES gains an entry. */
    public static function ensureDefaults(): void
    {
        foreach (self::PLAN_TYPES as $plan) {
            foreach (self::MODULES as $module) {
                PlanLimit::firstOrCreate(
                    ['module' => $module, 'plan_type' => $plan],
                    ['max_records' => $plan === 'free' ? self::DEFAULT_FREE_LIMITS[$module] : null, 'is_premium' => $plan !== 'free'],
                );
            }
        }
    }

    private function currentCount(User $user, string $module): int
    {
        return match ($module) {
            'expenses' => $user->expenses()->count(),
            'debts' => $user->debts()->count(),
            'salary' => $user->salaryRecords()->count(),
            'categories' => $user->categories()->count(),
            'income' => $user->incomeRecords()->count(),
            'payment_sources' => $user->paymentSources()->count(),
        };
    }

    private function maxFor(string $module, string $plan): ?int
    {
        $row = PlanLimit::where('module', $module)->where('plan_type', $plan)->first();
        if ($row) {
            return $row->max_records; // null means unlimited
        }
        return $plan === 'free' ? self::DEFAULT_FREE_LIMITS[$module] : null;
    }

    private function adsEnabled(): bool
    {
        return (bool) AdSetting::query()->first()?->is_enabled;
    }

    /** @return array{allowed:bool,planType:string,limit:?int,current:int,adCreditsRemaining:int,canWatchAd:bool} */
    public function check(User $user, string $module): array
    {
        $plan = $user->planType();
        $max = $this->maxFor($module, $plan);
        $current = $this->currentCount($user, $module);

        if ($max === null) {
            return ['allowed' => true, 'planType' => $plan, 'limit' => null, 'current' => $current, 'adCreditsRemaining' => 0, 'canWatchAd' => false];
        }

        $credits = $plan === 'free'
            ? (int) AdUnlock::where('user_id', $user->id)->where('module', $module)->value('credits_remaining')
            : 0;
        $allowed = $current < $max + $credits;

        return [
            'allowed' => $allowed,
            'planType' => $plan,
            'limit' => $max,
            'current' => $current,
            'adCreditsRemaining' => $credits,
            'canWatchAd' => ! $allowed && $plan === 'free' && $this->adsEnabled(),
        ];
    }

    public function all(User $user): array
    {
        self::ensureDefaults();
        $out = [];
        foreach (self::MODULES as $module) {
            $c = $this->check($user, $module);
            $c['canWatchAd'] = $c['planType'] === 'free' && $c['limit'] !== null && $this->adsEnabled();
            unset($c['allowed']);
            $out[$module] = $c;
        }
        return $out;
    }
}
