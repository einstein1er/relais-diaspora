<?php
namespace App\Modules\Payment\Infrastructure;

use App\Modules\Payment\Infrastructure\Models\Payment;

/** Simulateur de prestataire : succes, echec, retard, rejeu. Produit des webhooks signes. */
class PspSimulator
{
    public function __construct(private HmacVerifier $hmac) {}

    /** @return array{body:string, signature:string, timestamp:int} */
    public function buildWebhook(Payment $p, string $outcome, ?string $eventId = null): array
    {
        $body = json_encode([
            'event_id' => $eventId ?? 'evt_'.bin2hex(random_bytes(8)),
            'payment_id' => $p->id,
            'status' => $outcome === 'failure' ? 'failed' : 'succeeded',
            'reference' => 'PSP-'.strtoupper(bin2hex(random_bytes(4))),
        ]);
        $ts = $outcome === 'late' ? time() - 120 : time();
        return ['body' => $body, 'signature' => $this->hmac->sign($body, $ts, config('payment.webhook_secret')), 'timestamp' => $ts];
    }
}
