<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * Sends push notifications through Expo's push service (https://docs.expo.dev/push-notifications/sending-notifications/).
 * No SDK needed — it's one HTTP endpoint that takes an Expo push token and a payload.
 */
class ExpoPushService
{
    private const ENDPOINT = 'https://exp.host/--/api/v2/push/send';

    /** @param array<string, mixed> $data */
    public function send(User $user, string $title, string $body, array $data = []): bool
    {
        if (! $user->expo_push_token) {
            return false;
        }

        $response = Http::asJson()->post(self::ENDPOINT, [
            'to' => $user->expo_push_token,
            'title' => $title,
            'body' => $body,
            // Expo's schema requires an object here — json_encode([]) would emit `[]`, which it rejects.
            'data' => (object) $data,
            'sound' => 'default',
        ]);

        if ($response->failed()) {
            Log::warning('Expo push send failed', ['user_id' => $user->id, 'status' => $response->status(), 'body' => $response->body()]);
            return false;
        }

        // A malformed/unregistered token comes back as a 200 with an error inside the ticket.
        $error = $response->json('data.details.error');
        if ($error === 'DeviceNotRegistered') {
            $user->update(['expo_push_token' => null]);
        }

        return $error === null;
    }
}
