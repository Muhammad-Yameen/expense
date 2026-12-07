<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SalaryRecord extends Model
{
    protected $table = 'salary_records';

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return ['expected_amount' => 'float', 'received_amount' => 'float', 'received_date' => 'date:Y-m-d'];
    }

    public function user(): BelongsTo { return $this->belongsTo(User::class); }

    public static function statusFor(float $expected, float $received): string
    {
        if ($received <= 0) return 'pending';
        return $received >= $expected ? 'full' : 'partial';
    }
}
