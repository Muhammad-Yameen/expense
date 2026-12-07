<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Debt extends Model
{
    protected $table = 'debts';

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return ['amount' => 'float', 'returned_amount' => 'float', 'date' => 'date:Y-m-d', 'settled_at' => 'datetime'];
    }

    public function user(): BelongsTo { return $this->belongsTo(User::class); }
}
