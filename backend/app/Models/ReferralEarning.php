<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ReferralEarning extends Model
{
    protected $table = 'referral_earnings';

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return ['subscription_price' => 'float', 'bonus_amount' => 'float', 'bonus_percent' => 'integer'];
    }

    public function referrer(): BelongsTo { return $this->belongsTo(User::class, 'referrer_id'); }
    public function referredUser(): BelongsTo { return $this->belongsTo(User::class, 'referred_user_id'); }
}
