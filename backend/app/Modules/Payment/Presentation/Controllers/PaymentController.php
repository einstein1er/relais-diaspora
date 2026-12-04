<?php
namespace App\Modules\Payment\Presentation\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Payment\Application\{ConfirmPayment, InitiatePayment, OpenDispute};
use App\Modules\Payment\Infrastructure\Models\Payment;
use App\Modules\Requests\Infrastructure\Models\Mission;
use DomainException;
use Illuminate\Http\Request;

class PaymentController extends Controller
{
    private function view(Payment $p): array
    {
        return ['id' => $p->id, 'mission_id' => $p->mission_id, 'amount_xof' => $p->amount_xof, 'state' => $p->state->value,
                'ledger' => $p->ledger->map->only(['type', 'amount_xof', 'reference', 'created_at'])];
    }

    public function show(Request $r, Payment $payment)
    {
        $this->authorize('participate', $payment->mission);
        return $this->view($payment->load('ledger'));
    }

    public function store(Request $r, InitiatePayment $uc)
    {
        $d = $r->validate(['mission_id' => 'required|integer|exists:missions,id', 'idempotency_key' => 'required|string|max:80']);
        try { $p = $uc->handle($r->user(), Mission::findOrFail($d['mission_id']), $d['idempotency_key']); }
        catch (DomainException $e) { return response()->json(['message' => $e->getMessage()], 403); }
        return response()->json($this->view($p->load('ledger')), 201);
    }

    public function confirm(Request $r, Payment $payment, ConfirmPayment $uc)
    {
        $this->authorize('participate', $payment->mission);
        $d = $r->validate(['otp' => 'required|string|size:6']);
        try {
            $p = $r->user()->id === $payment->mission->client_id
                ? $uc->byClient($r->user(), $payment, $d['otp'])
                : $uc->byProvider($r->user(), $payment, $d['otp']);
        } catch (DomainException $e) { return response()->json(['message' => $e->getMessage()], 422); }
        return $this->view($p->load('ledger'));
    }

    public function dispute(Request $r, Payment $payment, OpenDispute $uc)
    {
        $this->authorize('participate', $payment->mission);
        $d = $r->validate(['reason' => 'required|string|max:500']);
        try { return response()->json($uc->handle($r->user(), $payment, $d['reason']), 201); }
        catch (DomainException $e) { return response()->json(['message' => $e->getMessage()], 422); }
    }
}
