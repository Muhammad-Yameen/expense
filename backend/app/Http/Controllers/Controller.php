<?php

namespace App\Http\Controllers;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;

abstract class Controller
{
    /** Records belong to one user. Anyone else gets a 404, as if the record did not exist. */
    protected function authorizeOwner(Request $request, Model $model): void
    {
        abort_if((int) $model->user_id !== (int) $request->user()->id, 404);
    }
}
