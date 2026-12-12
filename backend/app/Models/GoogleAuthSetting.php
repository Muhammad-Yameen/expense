<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class GoogleAuthSetting extends Model
{
    protected $table = 'google_auth_settings';

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return ['is_enabled' => 'boolean'];
    }
}
