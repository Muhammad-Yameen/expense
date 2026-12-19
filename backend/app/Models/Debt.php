<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use App\Models\Concerns\HasSyncUuid;

class Debt extends Model
{
    use HasSyncUuid, SoftDeletes;

    protected $table = 'debts';

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'amount' => 'float',
            'returned_amount' => 'float',
            'affects_balance' => 'boolean',
            'date' => 'date:Y-m-d',
            'settled_at' => 'datetime',
            'deleted_at' => 'datetime',
        ];
    }

    /** Keeps status/settled_at consistent with amount/returned_amount — called from both the controller and the sync push path. */
    public function recomputeStatus(): void
    {
        $this->returned_amount = min($this->returned_amount, $this->amount);
        if ($this->returned_amount >= $this->amount) {
            $this->status = 'settled';
            $this->settled_at ??= now();
        } else {
            $this->status = $this->returned_amount > 0 ? 'partial' : 'pending';
            $this->settled_at = null;
        }
    }

    public function user(): BelongsTo { return $this->belongsTo(User::class); }

    public function repayments(): HasMany { return $this->hasMany(DebtRepayment::class)->orderByDesc('date')->orderByDesc('id'); }
}
