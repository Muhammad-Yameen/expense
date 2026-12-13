<?php

namespace App\Models\Concerns;

use Illuminate\Support\Str;

/**
 * Every offline-syncable row needs a stable, client-generate-able identity that isn't the
 * auto-increment id (so the mobile app can create one locally, offline, before it ever talks
 * to the server). Rows created through the normal web/API controllers — which don't know
 * about sync — still need one, so it's auto-assigned here whenever nothing already set it.
 */
trait HasSyncUuid
{
    protected static function bootHasSyncUuid(): void
    {
        static::creating(function ($model) {
            $model->uuid ??= (string) Str::uuid();
        });
    }
}
