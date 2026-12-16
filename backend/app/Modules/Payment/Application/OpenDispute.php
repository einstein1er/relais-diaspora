<?php
namespace App\Modules\Payment\Application;

use App\Modules\Identity\Infrastructure\Models\User;
use App\Modules\Payment\Domain\PaymentState;
use App\Modules\Payment\Infrastructure\Ledger;
use App\Modules\Payment\Infrastructure\Models\{Dispute, Payment};
use DomainException;
use Illuminate\Support\Facades\DB;

class OpenDispute
{
    public function __construct(private Ledger $ledger) {}

    public function handle(User $u, Payment $p, string $reason): Dispute
    {
        return DB::transaction(function () use ($u, $p, $reason) {
            $p = Payment::lockForUpdate()->find($p->id);
            $m = $p->mission;
            $from = $p->state;
            if ($from === PaymentState::Escrowed) {                 // contestation du client (etat 3)
                if ($m->client_id !== $u->id) throw new DomainException('Acces interdit');
            } elseif ($from === PaymentState::AwaitingConfirmation) { // non-recu de l'intervenant (etat 5)
                if ($m->provider_id !== $u->id) throw new DomainException('Acces interdit');
                $delay = (int) config('payment.dispute_delay_h');
                if (! $p->payout_sent_at || $p->payout_sent_at->gt(now()->subHours($delay))) {
                    throw new DomainException("Delai de {$delay} h non ecoule");
                }
            } else throw new DomainException('Litige impossible dans cet etat');

            $p->state = $p->state->transitionTo(PaymentState::Disputed);
            $p->save();
            $this->ledger->append($p, 'disputed', 0, $reason);
            return Dispute::create(['payment_id' => $p->id, 'opened_by' => $u->id, 'reason' => $reason, 'opened_from_state' => $from->value]);
        });
    }
}
