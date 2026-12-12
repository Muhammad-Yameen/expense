<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\GoogleAuthSetting;
use App\Models\User;
use App\Services\DefaultUserData;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password as PasswordRule;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function register(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'confirmed', PasswordRule::min(8)],
            'country' => ['nullable', 'string', 'max:10'],
            'mobile_number' => ['nullable', 'string', 'max:40'],
            'default_currency' => ['nullable', 'string', 'max:10'],
            'referral_code' => ['nullable', 'string', 'max:16'],
        ]);

        $usedCode = isset($data['referral_code']) ? strtoupper(trim($data['referral_code'])) : null;
        if ($usedCode && ! User::where('referral_code', $usedCode)->exists()) {
            throw ValidationException::withMessages(['referral_code' => 'This referral code is not valid.']);
        }

        $user = DB::transaction(function () use ($data, $usedCode) {
            $user = User::create([
                'name' => trim($data['name']),
                'email' => strtolower(trim($data['email'])),
                'password' => $data['password'],
                'role' => User::ROLE_USER,
                'country' => $data['country'] ?? null,
                'mobile_number' => $data['mobile_number'] ?? null,
                'default_currency' => $data['default_currency'] ?? 'USD',
                'referral_code' => DefaultUserData::referralCode(),
                'used_referral_code' => $usedCode ?: null,
            ]);
            DefaultUserData::seed($user);
            return $user;
        });

        return response()->json([
            'user' => $user,
            'token' => $user->createToken('web')->plainTextToken,
        ], 201);
    }

    public function login(Request $request)
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = User::where('email', strtolower(trim($data['email'])))->first();
        if (! $user || ! Hash::check($data['password'], $user->password)) {
            throw ValidationException::withMessages(['email' => 'Invalid email or password.']);
        }

        return response()->json([
            'user' => $user,
            'token' => $user->createToken('web')->plainTextToken,
        ]);
    }

    /**
     * Sign in (or sign up) with a Google access token obtained on-device via
     * expo-auth-session. We verify it by asking Google's own userinfo
     * endpoint for the profile it belongs to — a 401 there means the token
     * is invalid or expired, so there is nothing else to check locally.
     */
    public function googleLogin(Request $request)
    {
        $settings = GoogleAuthSetting::query()->first();
        if (! $settings?->is_enabled) {
            return response()->json(['message' => 'Google sign-in is not available right now.'], 403);
        }

        $data = $request->validate([
            'access_token' => ['required', 'string'],
        ]);

        $response = Http::withToken($data['access_token'])->get('https://www.googleapis.com/oauth2/v3/userinfo');
        if (! $response->successful()) {
            throw ValidationException::withMessages(['access_token' => 'That Google sign-in could not be verified. Please try again.']);
        }

        $profile = $response->json();
        $emailVerified = filter_var($profile['email_verified'] ?? false, FILTER_VALIDATE_BOOLEAN);
        if (empty($profile['sub']) || empty($profile['email']) || ! $emailVerified) {
            throw ValidationException::withMessages(['access_token' => 'That Google account has no verified email.']);
        }

        $email = strtolower(trim($profile['email']));
        $user = User::where('google_id', $profile['sub'])->first()
            ?? User::where('email', $email)->first();

        if ($user) {
            $user->forceFill([
                'google_id' => $profile['sub'],
                'avatar_url' => $profile['picture'] ?? $user->avatar_url,
            ])->save();
        } else {
            $user = DB::transaction(function () use ($profile, $email) {
                $user = User::create([
                    'name' => $profile['name'] ?? $email,
                    'email' => $email,
                    'password' => Str::random(40),
                    'role' => User::ROLE_USER,
                    'default_currency' => 'USD',
                    'referral_code' => DefaultUserData::referralCode(),
                    'google_id' => $profile['sub'],
                    'avatar_url' => $profile['picture'] ?? null,
                    'email_verified_at' => now(),
                ]);
                DefaultUserData::seed($user);
                return $user;
            });
        }

        return response()->json([
            'user' => $user,
            'token' => $user->createToken('mobile-google')->plainTextToken,
        ]);
    }

    public function me(Request $request)
    {
        return response()->json(['user' => $request->user()]);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()?->delete();
        return response()->json(['ok' => true]);
    }

    public function forgotPassword(Request $request)
    {
        $request->validate(['email' => ['required', 'email']]);
        Password::sendResetLink(['email' => strtolower(trim($request->input('email')))]);

        // Same answer whether or not the email exists, so accounts can't be discovered.
        return response()->json(['message' => 'If that email has an account, a reset link has been sent.']);
    }

    public function resetPassword(Request $request)
    {
        $request->validate([
            'token' => ['required', 'string'],
            'email' => ['required', 'email'],
            'password' => ['required', 'confirmed', PasswordRule::min(8)],
        ]);

        $status = Password::reset(
            $request->only('email', 'password', 'password_confirmation', 'token'),
            function (User $user, string $password) {
                $user->forceFill(['password' => $password, 'remember_token' => Str::random(60)])->save();
                $user->tokens()->delete();
                event(new PasswordReset($user));
            }
        );

        if ($status !== Password::PASSWORD_RESET) {
            throw ValidationException::withMessages(['email' => __($status)]);
        }

        return response()->json(['message' => 'Your password has been reset. You can log in now.']);
    }
}
