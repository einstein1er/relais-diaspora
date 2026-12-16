<?php

namespace App\Modules\Backoffice\Http\Controllers;

use App\Modules\Backoffice\Support\Util;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\DB;


class ActivityController extends Controller
{

    public function index(Request $r)
    {
        $q = DB::table('activity_log')->leftJoin('users', 'users.id', '=', 'activity_log.user_id')->orderByDesc('activity_log.id');
        if ($r->filled('action')) {
            $q->where('activity_log.action', $r->query('action'));
        }
        $rows = $q->limit(200)->get(['activity_log.id', 'activity_log.user_id', 'users.pseudo', 'activity_log.action', 'activity_log.meta', 'activity_log.created_at'])
            ->map(function ($x) {
                $x->meta = $x->meta ? json_decode($x->meta, true) : null;
                return $x;
            });
        return response()->json(['data' => $rows]);
    }

}
