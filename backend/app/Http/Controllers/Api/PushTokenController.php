<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\ExpoPushService;
use Illuminate\Http\Request;

class PushTokenController extends Controller
{
    /** Register (or replace) the Expo push token for this user's current device. */
    public function store(Request $request)
    {
        $data = $request->validate([
            'expo_push_token' => ['required', 'string', 'starts_with:ExponentPushToken[,ExpoPushToken['],
        ]);
        $request->user()->update(['expo_push_token' => $data['expo_push_token']]);

        return ['ok' => true];
    }

    public function destroy(Request $request)
    {
        $request->user()->update(['expo_push_token' => null]);

        return ['ok' => true];
    }

    /** Send a real push to this user's registered device, so they can confirm it arrives. */
    public function test(Request $request, ExpoPushService $push)
    {
        $user = $request->user();
        if (! $user->expo_push_token) {
            return response()->json(['message' => 'No device is registered for push notifications yet.'], 422);
        }

        $sent = $push->send($user, 'Expense Manager', 'This is a test push notification. If you can see this, it works!');

        return $sent
            ? ['ok' => true]
            : response()->json(['message' => 'Expo could not deliver the push. The device token may be stale — try reopening the app.'], 502);
    }
}
