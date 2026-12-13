<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use App\Models\Concerns\HasSyncUuid;

class Expense extends Model
{
    use HasSyncUuid, SoftDeletes;

    protected $table = 'expenses';

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return ['amount' => 'float', 'date' => 'date:Y-m-d', 'credit_card_settled' => 'boolean', 'deleted_at' => 'datetime'];
    }

    public function user(): BelongsTo { return $this->belongsTo(User::class); }
    public function paymentSource(): BelongsTo { return $this->belongsTo(PaymentSource::class); }
}
