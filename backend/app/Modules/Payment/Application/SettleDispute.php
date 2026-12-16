<?php
namespace App\Modules\Payment\Application;

use App\Modules\Identity\Infrastructure\Models\User;
use App\Modules\Payment\Domain\PaymentState;
use App\Modules\Payment\Infrastructure\Ledger;
use App\Modules\Payment\Infrastructure\Models\{Dispute, Payment};
use DomainException;
use Illuminate\Support\Facades\DB;

/** Un responsable verse ou rembourse ; sa decision est tracee (disputes + journal). */
class SettleDispute
{
    public function __construct(private Ledger $ledger) {}

    public function handle(User $manager, Dispute $d, string $decision, ?string $note): Dispute
    {
        if (! in_array($manager->role, ['manager', 'admin'], true)) throw new DomainException('Acces interdit');
        return DB::transaction(function () use ($manager, $d, $decision, $note) {
            $d = Dispute::lockForUpdate()->find($d->id);
            if ($d->status !== 'open') throw new DomainException('Litige deja traite');
            $p = Payment::lockForUpdate()->find($d->payment_id);
            $target = $decision === 'pay' ? PaymentState::Closed : PaymentState::Refunded;
            $p->state = $p->state->transitionTo($target);
            if ($target === PaymentState::Closed) $p->closed_at = now();
            $p->save();
            $this->ledger->append($p, $decision === 'pay' ? 'dispute_pay' : 'dispute_refund', $p->amount_xof, 'manager:'.$manager->id);
            $d->update(['status' => 'resolved', 'decision' => $decision, 'decided_by' => $manager->id, 'decision_note' => $note, 'decided_at' => now()]);
            return $d->refresh();
        });
    }
}
