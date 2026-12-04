<?php
namespace App\Modules\Payment\Infrastructure;

/** Signature = HMAC-SHA256( timestamp . "." . corps ), avec tolerance d'horodatage. */
class HmacVerifier
{
    public function sign(string $body, int $ts, string $secret): string
    {
        return hash_hmac('sha256', $ts.'.'.$body, $secret);
    }

    public function verify(string $body, string $sig, int $ts, string $secret, int $tolerance = 300): bool
    {
        if ($secret === '' || abs(time() - $ts) > $tolerance) return false;
        return hash_equals($this->sign($body, $ts, $secret), $sig);
    }
}
