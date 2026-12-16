<?php

namespace App\Modules\Backoffice\Http\Controllers;

use App\Modules\Backoffice\Support\Util;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\DB;
use App\Modules\Backoffice\Http\Requests\ActivityRequest;
use Illuminate\Support\Facades\Schema;

class ProviderController extends Controller
{

    private function ratingCol(): ?string
    {
        if (!Schema::hasTable('reviews')) {
            return null;
        }
        foreach (['provider_id', 'reviewee_id', 'target_id'] as $c) {
            if (Schema::hasColumn('reviews', $c)) {
                return $c;
            }
        }
        return null;
    }

    private function rating($uid): array
    {
        $c = $this->ratingCol();
        if (!$c) {
            return ['rating' => null, 'reviews_count' => 0];
        }
        $q = DB::table('reviews')->where($c, $uid);
        $cnt = (int) $q->count();
        return ['rating' => $cnt ? round((float) $q->avg('rating'), 2) : null, 'reviews_count' => $cnt];
    }

    public function me(Request $r)
    {
        $u = DB::table('users')->where('id', $r->user()->id)->first(['id', 'pseudo', 'activity', 'is_online']);
        return response()->json(['id' => $u->id, 'pseudo' => $u->pseudo, 'activity' => $u->activity, 'is_online' => (bool) $u->is_online] + $this->rating($u->id));
    }

    public function setActivity(ActivityRequest $r)
    {
        $a = $r->validated()['activity'];
        DB::table('users')->where('id', $r->user()->id)->update(['activity' => $a, 'is_online' => $a !== 'offline', 'updated_at' => now()]);
        return $this->me($r);
    }

    public function index()
    {
        $rows = DB::table('users')->where('role', 'provider')->orderByDesc('is_online')->orderBy('pseudo')
            ->get(['id', 'pseudo', 'activity', 'is_online'])
            ->map(function ($u) {
                return ['id' => $u->id, 'pseudo' => $u->pseudo, 'activity' => $u->activity, 'is_online' => (bool) $u->is_online] + $this->rating($u->id);
            });
        return response()->json(['data' => $rows]);
    }

}
