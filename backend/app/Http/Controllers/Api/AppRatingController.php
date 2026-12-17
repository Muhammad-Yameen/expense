<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AppRating;
use Illuminate\Http\Request;

class AppRatingController extends Controller
{
    /** Records an in-app star rating (and optional feedback) against this user, for the admin panel to review. */
    public function store(Request $request)
    {
        $data = $request->validate([
            'rating' => ['required', 'integer', 'between:1,5'],
            'feedback' => ['nullable', 'string', 'max:2000'],
            'platform' => ['nullable', 'string', 'in:ios,android'],
            'app_version' => ['nullable', 'string', 'max:20'],
        ]);

        AppRating::create([...$data, 'user_id' => $request->user()->id]);

        return ['ok' => true];
    }
}
