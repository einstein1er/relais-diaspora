<?php

namespace App\Modules\Backoffice\Http\Controllers;

use App\Modules\Backoffice\Support\Util;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\DB;
use App\Modules\Backoffice\Http\Requests\ReviewRequest;
use Illuminate\Support\Facades\Schema;

class ReviewController extends Controller
{

    public function store(ReviewRequest $r, $id)
    {
        $u = $r->user();
        $mission = DB::table('missions')->where('id', $id)->first();
        abort_unless($mission, 404, 'Mission introuvable');
        $mine = Util::scopeClient(DB::table('missions')->where('missions.id', $id), $u->id)->exists();
        abort_unless($mine, 403, 'Acces refuse');

        $cols = Schema::getColumnListing('reviews');
        $reviewerCol = collect(['reviewer_id', 'author_id', 'client_id', 'user_id'])->first(fn($c) => in_array($c, $cols, true));
        if ($reviewerCol && DB::table('reviews')->where('mission_id', $id)->where($reviewerCol, $u->id)->exists()) {
            abort(422, 'Avis deja depose');
        }

        $d = $r->validated();
        $cand = [
            'mission_id' => (int) $id, 'rating' => $d['rating'], 'comment' => $d['comment'] ?? null,
            'reviewer_id' => $u->id, 'author_id' => $u->id, 'client_id' => $u->id, 'user_id' => $u->id,
            'provider_id' => $mission->provider_id ?? null, 'reviewee_id' => $mission->provider_id ?? null, 'target_id' => $mission->provider_id ?? null,
            'created_at' => now(), 'updated_at' => now(),
        ];
        $row = array_intersect_key($cand, array_flip($cols));
        if ($reviewerCol) {
            $row = array_diff_key($row, array_flip(array_diff(['reviewer_id', 'author_id', 'client_id', 'user_id'], [$reviewerCol]))) ;
        }
        $rid = DB::table('reviews')->insertGetId($row);
        Util::log($u->id, 'review_created', ['mission' => (int) $id, 'rating' => $d['rating']]);
        if (!empty($mission->provider_id)) {
            Util::notify($mission->provider_id, 'review', 'Nouvel avis recu', null, '/missions/' . $id);
        }
        return response()->json(['id' => $rid, 'mission_id' => (int) $id, 'rating' => $d['rating'], 'comment' => $d['comment'] ?? null], 201);
    }

}
