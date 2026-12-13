<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use App\Models\Concerns\HasSyncUuid;

class Category extends Model
{
    use HasSyncUuid, SoftDeletes;

    protected $table = 'categories';

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return ['deleted_at' => 'datetime'];
    }

    public function user(): BelongsTo { return $this->belongsTo(User::class); }
}
