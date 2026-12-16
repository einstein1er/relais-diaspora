<?php

namespace App\Modules\Backoffice\Http\Controllers;

use App\Modules\Backoffice\Support\Util;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\DB;
use App\Modules\Backoffice\Http\Requests\WithdrawalRequest;
use App\Modules\Backoffice\Http\Requests\WithdrawalDecisionRequest;
use Illuminate\Validation\ValidationException;

class WalletController extends Controller
{

    public function show(Request $r)
    {
        $u = $r->user();
        $role = Util::role($u);
        $pct = Util::commission()->platform_pct;
        $entries = [];

        if ($role === 'provider') {
            $rows = DB::table('payments')->join('missions', 'missions.id', '=', 'payments.mission_id')
                ->where('missions.provider_id', $u->id)->whereIn('payments.state', Util::PAID)
                ->orderByDesc('payments.id')->get(['payments.id', 'payments.mission_id', 'payments.amount_xof', 'payments.created_at']);
            foreach ($rows as $p) {
                [$g, $c, $n] = Util::split((int) $p->amount_xof, $pct);
                $entries[] = ['type' => 'gain', 'mission_id' => $p->mission_id, 'gross' => $g, 'commission' => $c, 'net' => $n, 'date' => $p->created_at];
            }
            foreach (DB::table('withdrawals')->where('user_id', $u->id)->orderByDesc('id')->get() as $w) {
                $entries[] = ['type' => 'withdrawal', 'id' => $w->id, 'amount_xof' => (int) $w->amount_xof, 'status' => $w->status, 'note' => $w->note, 'date' => $w->created_at];
            }
            usort($entries, fn($a, $b) => strcmp((string) $b['date'], (string) $a['date']));
            return response()->json([
                'balance_xof' => Util::providerAvailable($u->id),
                'total_earned_xof' => Util::providerNet($u->id),
                'platform_pct' => (float) $pct,
                'entries' => $entries,
            ]);
        }

        $q = Util::scopeClient(DB::table('payments')->join('missions', 'missions.id', '=', 'payments.mission_id'), $u->id)
            ->orderByDesc('payments.id')->get(['payments.id', 'payments.mission_id', 'payments.amount_xof', 'payments.state', 'payments.created_at']);
        foreach ($q as $p) {
            $entries[] = ['type' => 'payment', 'mission_id' => $p->mission_id, 'amount_xof' => (int) $p->amount_xof, 'state' => $p->state, 'date' => $p->created_at];
        }
        return response()->json(['balance_xof' => 0, 'entries' => $entries]);
    }

    public function withdraw(WithdrawalRequest $r)
    {
        $u = $r->user();
        $amount = (int) $r->validated()['amount_xof'];
        if ($amount > Util::providerAvailable($u->id)) {
            throw ValidationException::withMessages(['amount_xof' => 'Solde insuffisant']);
        }
        $id = DB::table('withdrawals')->insertGetId([
            'user_id' => $u->id, 'amount_xof' => $amount, 'status' => 'pending', 'created_at' => now(), 'updated_at' => now(),
        ]);
        Util::log($u->id, 'withdrawal_requested', ['withdrawal' => $id, 'amount' => $amount]);
        return response()->json(['id' => $id, 'amount_xof' => $amount, 'status' => 'pending'], 201);
    }

    public function adminIndex()
    {
        $rows = DB::table('withdrawals')->join('users', 'users.id', '=', 'withdrawals.user_id')
            ->orderByRaw("case when withdrawals.status='pending' then 0 else 1 end")->orderByDesc('withdrawals.id')
            ->get(['withdrawals.id', 'withdrawals.user_id', 'users.pseudo', 'withdrawals.amount_xof', 'withdrawals.status', 'withdrawals.note', 'withdrawals.created_at', 'withdrawals.decided_at']);
        return response()->json(['data' => $rows]);
    }

    public function decide(WithdrawalDecisionRequest $r, $id)
    {
        $w = DB::table('withdrawals')->where('id', $id)->first();
        abort_unless($w, 404);
        abort_unless($w->status === 'pending', 422, 'Deja traite');
        $d = $r->validated();
        DB::table('withdrawals')->where('id', $id)->update([
            'status' => $d['decision'], 'note' => $d['note'] ?? null,
            'decided_by' => $r->user()->id, 'decided_at' => now(), 'updated_at' => now(),
        ]);
        Util::log($r->user()->id, 'withdrawal_decided', ['withdrawal' => (int) $id, 'decision' => $d['decision']]);
        Util::notify($w->user_id, 'withdrawal', $d['decision'] === 'paid' ? 'Retrait paye' : 'Retrait refuse', $d['note'] ?? null, '/wallet');
        return response()->json(['id' => (int) $id, 'status' => $d['decision']]);
    }

    public function finance()
    {
        $pct = Util::commission()->platform_pct;
        $gross = 0; $com = 0; $net = 0;
        foreach (DB::table('payments')->whereIn('state', Util::CASHED)->get(['amount_xof']) as $p) {
            [$g, $c, $n] = Util::split((int) $p->amount_xof, $pct);
            $gross += $g; $com += $c; $net += $n;
        }
        return response()->json([
            'total_collected_xof' => $gross,
            'commissions_xof' => $com,
            'provider_net_xof' => $net,
            'withdrawals_paid_xof' => (int) DB::table('withdrawals')->where('status', 'paid')->sum('amount_xof'),
            'withdrawals_pending_xof' => (int) DB::table('withdrawals')->where('status', 'pending')->sum('amount_xof'),
        ]);
    }

}
