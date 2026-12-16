<?php
namespace App\Modules\Payment\Application;

use App\Modules\Payment\Domain\PaymentState;
use App\Modules\Payment\Infrastructure\{HmacVerifier, Ledger};
use App\Modules\Payment\Infrastructure\Models\Payment;
use DomainException;
use Illuminate\Support\Facades\DB;

class HandlePspWebhook
{
    public function __construct(private HmacVerifier $hmac, private Ledger $ledger) {}

    /** @return string ok|duplicate */
    public function handle(string $body, string $signature, int $timestamp): string
    {
        if (! $this->hmac->verify($body, $signature, $timestamp, config('payment.webhook_secret'), (int) config('payment.webhook_tolerance'))) {
            throw new DomainException('Signature invalide');
        }
        $e = json_decode($body, true);
        return DB::transaction(function () use ($e) {
            $inserted = DB::table('webhook_events')->insertOrIgnore([   // rejeu => 0 ligne
                'event_id' => $e['event_id'], 'payload' => json_encode($e), 'received_at' => now(),
            ]);
            if (! $inserted) return 'duplicate';

            $p = Payment::lockForUpdate()->findOrFail($e['payment_id']);
            if ($e['status'] === 'succeeded') {
                $p->state = $p->state->transitionTo(PaymentState::Escrowed);
                $p->psp_reference = $e['reference'];
                $this->ledger->append($p, 'escrowed', $p->amount_xof, $e['reference']);
            } else {
                $p->state = $p->state->transitionTo(PaymentState::Failed);
                $this->ledger->append($p, 'failed', 0, $e['reference'] ?? null);
            }
            $p->save();
            return 'ok';
        });
    }
}
