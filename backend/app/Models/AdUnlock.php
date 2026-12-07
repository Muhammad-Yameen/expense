<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AdUnlock extends Model
{
    protected $table = 'ad_unlocks';

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return ['credits_remaining' => 'integer', 'total_earned' => 'integer'];
    }

    public function user(): BelongsTo { return $this->belongsTo(User::class); }
}
