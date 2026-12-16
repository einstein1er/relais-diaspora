<?php
namespace App\Modules\Messaging\Infrastructure;

/** Jeton JWT HS256 LiveKit sans dependance externe. Courte duree, pseudonyme uniquement. */
class LiveKitTokenFactory
{
    public function make(string $pseudo, string $room): string
    {
        $b64 = fn (string $s) => rtrim(strtr(base64_encode($s), '+/', '-_'), '=');
        $now = time();
        $payload = [
            'iss' => config('livekit.key'), 'sub' => $pseudo, 'name' => $pseudo,
            'nbf' => $now, 'exp' => $now + (int) config('livekit.ttl'),
            'video' => ['room' => $room, 'roomJoin' => true, 'canPublish' => true, 'canSubscribe' => true, 'canPublishSources' => ['microphone']],
        ];
        $head = $b64(json_encode(['alg' => 'HS256', 'typ' => 'JWT']));
        $body = $b64(json_encode($payload));
        $sig = $b64(hash_hmac('sha256', "$head.$body", config('livekit.secret'), true));
        return "$head.$body.$sig";
    }
}
