<?php
namespace App\Console\Commands;

use App\Modules\Moderation\Infrastructure\Models\Alert;
use App\Modules\Payment\Domain\PaymentState;
use App\Modules\Payment\Infrastructure\Models\Payment;
use Illuminate\Console\Command;

/** Planificateur : alerte le responsable pour les paiements non confirmes apres le delai (72 h). */
class EscalateOverdueDisputes extends Command
{
    protected $signature = 'payments:escalate';
    protected $description = 'Alerte sur les paiements en attente de confirmation depuis plus de N heures';

    public function handle(): int
    {
        Payment::where('state', PaymentState::AwaitingConfirmation->value)
            ->where('payout_sent_at', '<=', now()->subHours((int) config('payment.dispute_delay_h')))
            ->each(fn ($p) => Alert::firstOrCreate(
                ['user_id' => $p->mission->provider_id, 'type' => 'payment_overdue:'.$p->id, 'status' => 'open']));
        return self::SUCCESS;
    }
}
