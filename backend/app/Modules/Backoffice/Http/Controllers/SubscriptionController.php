<?php

namespace App\Modules\Backoffice\Http\Controllers;

use App\Modules\Backoffice\Support\Util;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\DB;


class SubscriptionController extends Controller
{

    private function current($uid)
    {
        $s = DB::table('subscriptions')->where('user_id', $uid)->first();
        if (!$s) {
            $end = now()->addDays(15);
            DB::table('subscriptions')->insert([
                'user_id' => $uid, 'status' => 'trial', 'trial_ends_at' => $end, 'starts_at' => now(), 'ends_at' => $end,
                'created_at' => now(), 'updated_at' => now(),
            ]);
            $s = DB::table('subscriptions')->where('user_id', $uid)->first();
        }
        return $s;
    }

    private function out($s): array
    {
        $ends = \Illuminate\Support\Carbon::parse($s->ends_at);
        $active = $ends->isFuture();
        return [
            'status' => $active ? $s->status : 'expired',
            'trial_ends_at' => $s->trial_ends_at, 'starts_at' => $s->starts_at, 'ends_at' => $s->ends_at,
            'days_left' => $active ? (int) ceil(now()->floatDiffInDays($ends)) : 0,
        ];
    }

    public function show(Request $r)
    {
        return response()->json($this->out($this->current($r->user()->id)));
    }

    public function renew(Request $r)
    {
        $s = $this->current($r->user()->id);
        $ends = \Illuminate\Support\Carbon::parse($s->ends_at);
        $base = $ends->isFuture() ? $ends : now();
        DB::table('subscriptions')->where('id', $s->id)->update([
            'status' => 'active', 'starts_at' => $s->starts_at ?: now(), 'ends_at' => $base->copy()->addDays(30), 'updated_at' => now(),
        ]);
        Util::log($r->user()->id, 'subscription_renewed', []);
        return response()->json($this->out($this->current($r->user()->id)));
    }

}
