<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AdSetting extends Model
{
    protected $table = 'ad_settings';

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return ['is_enabled' => 'boolean', 'ad_unlock_amount' => 'integer', 'ad_free_access_minutes' => 'integer'];
    }

}
