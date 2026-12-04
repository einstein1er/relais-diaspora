<?php
namespace App\Modules\Payment\Application;

use App\Modules\Identity\Infrastructure\Models\User;
use App\Modules\Payment\Domain\PaymentState;
use App\Modules\Payment\Infrastructure\Ledger;
use App\Modules\Payment\Infrastructure\Models\Payment;
use App\Modules\Requests\Domain\MissionState;
use DomainException;
use Illuminate\Support\Facades\DB;

/** Double confirmation : le client valide la remise, puis l'intervenant confirme la reception. */
class ConfirmPayment
{
    public function __construct(private Ledger $ledger) {}

    public function byClient(User $client, Payment $p, string $otp): Payment
    {
        return DB::transaction(function () use ($client, $p, $otp) {
            $p = Payment::lockForUpdate()->find($p->id);
            $m = $p->mission;
            if ($m->client_id !== $client->id) throw new DomainException('Acces interdit');
            $this->checkOtp($otp);
            if ($m->state !== MissionState::Delivered) throw new DomainException('Remise non validee');

            $p->state = $p->state->transitionTo(PaymentState::PayoutSent);   // 3 -> 4
            $p->payout_sent_at = now();
            $p->save();
            $this->ledger->append($p, 'payout_sent', $p->amount_xof, 'PAYOUT-'.$p->id);
            $m->state = $m->state->transitionTo(MissionState::Confirmed);
            $m->save();
            $p->state = $p->state->transitionTo(PaymentState::AwaitingConfirmation);  // 4 -> 5
            $p->save();
            return $p;
        });
    }

    public function byProvider(User $provider, Payment $p, string $otp): Payment
    {
        return DB::transaction(function () use ($provider, $p, $otp) {
            $p = Payment::lockForUpdate()->find($p->id);
            if ($p->mission->provider_id !== $provider->id) throw new DomainException('Acces interdit');
            $this->checkOtp($otp);
            $p->state = $p->state->transitionTo(PaymentState::Closed);        // 5 -> 6
            $p->closed_at = now();
            $p->save();
            $p->mission->update(['closed_at' => now()]);
            $this->ledger->append($p, 'closed', $p->amount_xof, 'RECEIPT-'.$p->id);
            return $p;
        });
    }

    private function checkOtp(string $otp): void
    {
        if (! hash_equals((string) config('payment.otp_fixed'), $otp)) throw new DomainException('OTP invalide');
    }
}
