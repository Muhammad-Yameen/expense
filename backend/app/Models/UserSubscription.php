<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserSubscription extends Model
{
    protected $table = 'user_subscriptions';

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return ['price' => 'float', 'started_at' => 'datetime', 'expires_at' => 'datetime', 'cancelled_at' => 'datetime'];
    }

    public function user(): BelongsTo { return $this->belongsTo(User::class); }

    public function isLifetime(): bool
    {
        return $this->billing_cycle === 'lifetime';
    }

    /** No real "never expires" column; a far-future date reads the same everywhere expires_at is already used. */
    public static function lifetimeExpiry(): \Illuminate\Support\Carbon
    {
        return now()->addYears(100);
    }
}
