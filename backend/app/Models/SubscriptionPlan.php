<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SubscriptionPlan extends Model
{
    protected $table = 'subscription_plans';

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'price' => 'float',
            'duration_days' => 'integer',
            'is_active' => 'boolean',
            'features' => 'array',
            'sort_order' => 'integer',
        ];
    }

    /** Seeds the 3 plan rows (disabled, $0) so the admin page has something to edit instead of being empty. */
    public static function ensureDefaults(): void
    {
        $defaults = [
            ['key' => 'monthly', 'name' => 'Monthly', 'duration_days' => 30, 'sort_order' => 1],
            ['key' => 'yearly', 'name' => 'Yearly', 'duration_days' => 365, 'sort_order' => 2],
            ['key' => 'lifetime', 'name' => 'Lifetime', 'duration_days' => null, 'sort_order' => 3],
        ];
        foreach ($defaults as $d) {
            self::firstOrCreate(
                ['key' => $d['key']],
                $d + ['price' => 0, 'currency' => 'USD', 'is_active' => false, 'features' => []],
            );
        }
    }
}
