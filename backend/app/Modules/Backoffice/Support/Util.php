<?php

namespace App\Modules\Backoffice\Support;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class Util
{
    public const PAID = ['released', 'paid_out', 'completed'];
    public const CASHED = ['escrowed', 'released', 'paid_out', 'completed'];
    public const RUBRICS = ['users', 'finance', 'withdrawals', 'tariffs', 'commissions', 'custom_services', 'activity'];

    public static function role($u): string
    {
        $r = $u->role;
        return $r instanceof \BackedEnum ? (string) $r->value : (string) $r;
    }

    public static function log($uid, string $action, array $meta = []): void
    {
        DB::table('activity_log')->insert([
            'user_id' => $uid, 'action' => $action, 'meta' => json_encode($meta),
            'created_at' => now(), 'updated_at' => now(),
        ]);
    }

    public static function notify($uid, string $type, string $title, ?string $body = null, ?string $link = null): void
    {
        DB::table('app_notifications')->insert([
            'user_id' => $uid, 'type' => $type, 'title' => $title, 'body' => $body, 'link' => $link,
            'read' => false, 'created_at' => now(), 'updated_at' => now(),
        ]);
    }

    public static function commission(): object
    {
        return DB::table('commission_configs')->orderBy('id')->first();
    }

    public static function split(int $gross, $pct): array
    {
        $c = (int) round($gross * (float) $pct / 100);
        return [$gross, $c, $gross - $c];
    }

    public static function scopeClient($q, $uid)
    {
        if (Schema::hasColumn('missions', 'client_id')) {
            return $q->where('missions.client_id', $uid);
        }
        $col = Schema::hasColumn('requests', 'client_id') ? 'client_id' : 'user_id';
        return $q->join('requests', 'requests.id', '=', 'missions.request_id')->where("requests.$col", $uid);
    }

    public static function providerNet($uid): int
    {
        $pct = self::commission()->platform_pct;
        $sum = 0;
        $rows = DB::table('payments')->join('missions', 'missions.id', '=', 'payments.mission_id')
            ->where('missions.provider_id', $uid)->whereIn('payments.state', self::PAID)->get(['payments.amount_xof']);
        foreach ($rows as $r) {
            $sum += self::split((int) $r->amount_xof, $pct)[2];
        }
        return $sum;
    }

    public static function providerAvailable($uid): int
    {
        $out = (int) DB::table('withdrawals')->where('user_id', $uid)->whereIn('status', ['pending', 'paid'])->sum('amount_xof');
        return self::providerNet($uid) - $out;
    }
}
