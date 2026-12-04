<?php
namespace App\Modules\Payment\Infrastructure;

use App\Modules\Payment\Infrastructure\Models\{LedgerEntry, Payment};

/** Journal en ajout seul : on n'expose que append(). */
class Ledger
{
    public function append(Payment $p, string $type, int $amountXof, ?string $reference = null): LedgerEntry
    {
        return LedgerEntry::create(['payment_id' => $p->id, 'type' => $type, 'amount_xof' => $amountXof, 'reference' => $reference]);
    }
}
