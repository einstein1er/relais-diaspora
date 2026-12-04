<?php
namespace App\Modules\Payment\Presentation\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Payment\Application\HandlePspWebhook;
use App\Modules\Payment\Infrastructure\Models\Payment;
use App\Modules\Payment\Infrastructure\PspSimulator;
use DomainException;

/** Declenche le prestataire simule (dev/test uniquement). */
class SimulatorController extends Controller
{
    public function __invoke(Payment $payment, string $outcome, PspSimulator $sim, HandlePspWebhook $uc)
    {
        abort_unless(in_array($outcome, ['success', 'failure', 'late', 'replay'], true), 404);
        abort_unless($payment->mission->client_id === request()->user()->id, 403);
        $w = $sim->buildWebhook($payment, $outcome);
        try {
            $results = [$uc->handle($w['body'], $w['signature'], $w['timestamp'])];
            if ($outcome === 'replay') $results[] = $uc->handle($w['body'], $w['signature'], $w['timestamp']);   // meme event_id
        } catch (DomainException $e) { return response()->json(['message' => $e->getMessage()], 401); }
        return ['results' => $results, 'state' => $payment->fresh()->state->value];
    }
}
