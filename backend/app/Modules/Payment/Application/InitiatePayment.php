<?php
namespace App\Modules\Payment\Application;

use App\Modules\Identity\Infrastructure\Models\User;
use App\Modules\Payment\Domain\{Money, PaymentState};
use App\Modules\Payment\Infrastructure\Ledger;
use App\Modules\Payment\Infrastructure\Models\Payment;
use App\Modules\Requests\Infrastructure\Models\Mission;
use DomainException;
use Illuminate\Support\Facades\DB;

class InitiatePayment
{
    public function __construct(private Ledger $ledger) {}

    /** Idempotent : meme cle => meme paiement, un seul effet (double clic). */
    public function handle(User $client, Mission $m, string $idempotencyKey): Payment
    {
        if ($m->client_id !== $client->id) throw new DomainException('Acces interdit');
        return DB::transaction(function () use ($m, $idempotencyKey) {
            if ($existing = Payment::where('mission_id', $m->id)->lockForUpdate()->first()) return $existing;
            $amount = new Money($m->offer->price_xof);
            $p = Payment::create([
                'mission_id' => $m->id, 'amount_xof' => $amount->xof,
                'state' => PaymentState::Initiated, 'idempotency_key' => $idempotencyKey,
            ]);
            $this->ledger->append($p, 'initiated', $amount->xof);
            $p->state = $p->state->transitionTo(PaymentState::AwaitingFunds);
            $p->save();
            $this->ledger->append($p, 'awaiting_funds', $amount->xof);
            return $p;
        });
    }
}
