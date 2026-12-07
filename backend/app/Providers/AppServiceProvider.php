<?php

namespace App\Providers;

use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        // Password reset emails link to the React app, not to Laravel.
        ResetPassword::createUrlUsing(function ($user, string $token) {
            return rtrim(explode(',', config('app.frontend_url'))[0], '/')
                .'/reset-password?token='.$token.'&email='.urlencode($user->getEmailForPasswordReset());
        });
    }
}
