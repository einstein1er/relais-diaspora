<?php
namespace App\Modules\Payment\Application;

use App\Modules\Payment\Domain\PaymentState;
use App\Modules\Payment\Infrastructure\Ledger;
use App\Shared\Events\MissionCancelled;

/** Annulation avant demarrage : si les fonds sont sequestres, remboursement. */
class RefundOnCancel
{
    public function __construct(private Ledger $ledger) {}
    public function handle(MissionCancelled $e): void
    {
        $p = $e->mission->payment;
        if ($p && $p->state === PaymentState::Escrowed) {
            $p->state = $p->state->transitionTo(PaymentState::Refunded);
            $p->save();
            $this->ledger->append($p, 'refunded', $p->amount_xof, 'cancel');
        }
    }
}
