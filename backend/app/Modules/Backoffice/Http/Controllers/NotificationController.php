<?php

namespace App\Modules\Backoffice\Http\Controllers;

use App\Modules\Backoffice\Support\Util;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\DB;


class NotificationController extends Controller
{

    public function index(Request $r)
    {
        $rows = DB::table('app_notifications')->where('user_id', $r->user()->id)->orderByDesc('id')->limit(100)->get()
            ->map(function ($n) {
                $n->read = (bool) $n->read;
                return $n;
            });
        return response()->json(['data' => $rows, 'unread' => $rows->where('read', false)->count()]);
    }

    public function readAll(Request $r)
    {
        DB::table('app_notifications')->where('user_id', $r->user()->id)->where('read', false)->update(['read' => true, 'updated_at' => now()]);
        return response()->json(['ok' => true]);
    }

}
