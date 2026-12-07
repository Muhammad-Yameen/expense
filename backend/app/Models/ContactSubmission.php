<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ContactSubmission extends Model
{
    protected $table = 'contact_submissions';

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [];
    }

}
