<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SubscriptionPricing extends Model
{
    protected $table = 'subscription_pricing';

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return ['monthly_price' => 'float', 'yearly_price' => 'float', 'referral_bonus_percent' => 'integer', 'is_active' => 'boolean'];
    }

}
