<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SubscriptionRequest extends Model
{
    protected $table = 'subscription_requests';

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return ['price' => 'float', 'activated_at' => 'datetime'];
    }

    public function user(): BelongsTo { return $this->belongsTo(User::class); }
    public function plan(): BelongsTo { return $this->belongsTo(SubscriptionPlan::class, 'subscription_plan_id'); }
    public function userSubscription(): BelongsTo { return $this->belongsTo(UserSubscription::class); }
}
