<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ReferralEarning;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password as PasswordRule;
use Illuminate\Validation\ValidationException;

class ProfileController extends Controller
{
    public function show(Request $request)
    {
        return response()->json($request->user());
    }

    public function update(Request $request)
    {
        $data = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'default_currency' => ['sometimes', 'required', 'string', 'max:10'],
            'country' => ['sometimes', 'nullable', 'string', 'max:10'],
            'mobile_number' => ['sometimes', 'nullable', 'string', 'max:40'],
        ]);
        $request->user()->update($data);
        return response()->json($request->user()->fresh());
    }

    public function changePassword(Request $request)
    {
        $data = $request->validate([
            'current_password' => ['required', 'string'],
            'password' => ['required', 'confirmed', PasswordRule::min(8)],
        ]);
        $user = $request->user();
        if (! Hash::check($data['current_password'], $user->password)) {
            throw ValidationException::withMessages(['current_password' => 'Your current password is not correct.']);
        }
        $user->update(['password' => $data['password']]);
        return response()->json(['ok' => true]);
    }

    /** Self-service account deletion: soft-deletes the user and revokes every token. */
    public function destroy(Request $request)
    {
        $data = $request->validate([
            'reason' => ['required', 'string', 'max:1000'],
        ]);
        $user = $request->user();
        $user->forceFill(['deletion_reason' => $data['reason']])->save();
        $user->tokens()->delete();
        $user->delete();
        return response()->json(['ok' => true]);
    }

    public function referrals(Request $request)
    {
        $earnings = ReferralEarning::with('referredUser:id,name')
            ->where('referrer_id', $request->user()->id)
            ->latest('id')
            ->get();

        return response()->json([
            'referral_code' => $request->user()->referral_code,
            'total_referrals' => $earnings->count(),
            'totals_by_currency' => $earnings->groupBy('currency')
                ->map(fn ($g, $cur) => ['currency' => $cur, 'total' => round($g->sum('bonus_amount'), 2)])->values(),
            'earnings' => $earnings->map(fn ($e) => [
                'id' => $e->id,
                'bonus_amount' => $e->bonus_amount,
                'bonus_percent' => $e->bonus_percent,
                'currency' => $e->currency,
                'status' => $e->status,
                'created_at' => $e->created_at,
                'referred_user_name' => $e->referredUser?->name ?? 'Deleted user',
            ]),
        ]);
    }
}
