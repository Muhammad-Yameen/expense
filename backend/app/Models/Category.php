<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Category extends Model
{
    protected $table = 'categories';

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [];
    }

    public function user(): BelongsTo { return $this->belongsTo(User::class); }
}
