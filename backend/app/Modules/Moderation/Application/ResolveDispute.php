<?php
namespace App\Modules\Moderation\Application;

use App\Modules\Identity\Infrastructure\Models\User;
use App\Modules\Payment\Application\SettleDispute;
use App\Modules\Payment\Infrastructure\Models\Dispute;

class ResolveDispute
{
    public function __construct(private SettleDispute $settle) {}
    public function handle(User $manager, Dispute $d, string $decision, ?string $note): Dispute
    {
        return $this->settle->handle($manager, $d, $decision, $note);
    }
}
