<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SeoSetting extends Model
{
    protected $table = 'seo_settings';

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [];
    }

}
