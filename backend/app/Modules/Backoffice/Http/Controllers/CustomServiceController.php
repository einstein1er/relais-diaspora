<?php

namespace App\Modules\Backoffice\Http\Controllers;

use App\Modules\Backoffice\Support\Util;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\DB;
use App\Modules\Backoffice\Http\Requests\StoreCustomServiceRequest;
use App\Modules\Backoffice\Http\Requests\CustomServiceMessageRequest;
use App\Modules\Backoffice\Http\Requests\CustomServiceDecisionRequest;

class CustomServiceController extends Controller
{

    private function withMessages($rows)
    {
        return $rows->map(function ($s) {
            $s->messages = DB::table('custom_service_messages')->join('users', 'users.id', '=', 'custom_service_messages.user_id')
                ->where('custom_service_id', $s->id)->orderBy('custom_service_messages.id')
                ->get(['custom_service_messages.id', 'custom_service_messages.user_id', 'users.pseudo', 'custom_service_messages.text', 'custom_service_messages.created_at']);
            return $s;
        });
    }

    public function mine(Request $r)
    {
        $rows = DB::table('custom_services')->where('user_id', $r->user()->id)->orderByDesc('id')->get();
        return response()->json(['data' => $this->withMessages($rows)]);
    }

    public function store(StoreCustomServiceRequest $r)
    {
        $id = DB::table('custom_services')->insertGetId([
            'user_id' => $r->user()->id, 'description' => $r->validated()['description'], 'status' => 'open',
            'created_at' => now(), 'updated_at' => now(),
        ]);
        Util::log($r->user()->id, 'custom_service_created', ['id' => $id]);
        foreach (DB::table('users')->where('role', 'admin')->pluck('id') as $aid) {
            Util::notify($aid, 'custom_service', 'Nouvelle demande sur mesure', null, '/admin/custom-services');
        }
        return response()->json(['id' => $id, 'status' => 'open'], 201);
    }

    public function index()
    {
        $rows = DB::table('custom_services')->join('users', 'users.id', '=', 'custom_services.user_id')
            ->orderByDesc('custom_services.id')
            ->get(['custom_services.*', 'users.pseudo']);
        return response()->json(['data' => $this->withMessages($rows)]);
    }

    private function allowed(Request $r, $s): bool
    {
        $u = $r->user();
        if ((int) $s->user_id === (int) $u->id) {
            return true;
        }
        $role = Util::role($u);
        if ($role === 'admin') {
            return true;
        }
        if ($role === 'manager') {
            $p = json_decode((string) DB::table('users')->where('id', $u->id)->value('permissions'), true) ?: [];
            return in_array('custom_services', $p, true);
        }
        return false;
    }

    public function message(CustomServiceMessageRequest $r, $id)
    {
        $s = DB::table('custom_services')->where('id', $id)->first();
        abort_unless($s, 404);
        abort_unless($this->allowed($r, $s), 403);
        $mid = DB::table('custom_service_messages')->insertGetId([
            'custom_service_id' => $id, 'user_id' => $r->user()->id, 'text' => $r->validated()['text'],
            'created_at' => now(), 'updated_at' => now(),
        ]);
        if ((int) $s->user_id !== (int) $r->user()->id) {
            Util::notify($s->user_id, 'custom_service', 'Nouveau message sur votre demande', null, '/custom-services');
        }
        return response()->json(['id' => $mid, 'text' => $r->validated()['text']], 201);
    }

    public function decision(CustomServiceDecisionRequest $r, $id)
    {
        $s = DB::table('custom_services')->where('id', $id)->first();
        abort_unless($s, 404);
        abort_unless($s->status === 'open', 422, 'Deja decide');
        $d = $r->validated();
        DB::table('custom_services')->where('id', $id)->update([
            'status' => $d['decision'], 'price_xof' => $d['decision'] === 'accepted' ? $d['price_xof'] : null,
            'decision_note' => $d['note'] ?? null, 'decided_by' => $r->user()->id, 'updated_at' => now(),
        ]);
        Util::log($r->user()->id, 'custom_service_decided', ['id' => (int) $id, 'decision' => $d['decision']]);
        Util::notify($s->user_id, 'custom_service', $d['decision'] === 'accepted' ? 'Demande acceptee' : 'Demande refusee', $d['note'] ?? null, '/custom-services');
        return response()->json(['id' => (int) $id, 'status' => $d['decision'], 'price_xof' => $d['price_xof'] ?? null]);
    }

}
