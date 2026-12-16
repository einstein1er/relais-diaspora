<?php

namespace App\Modules\Backoffice\Http\Controllers;

use App\Modules\Backoffice\Support\Util;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\DB;
use App\Modules\Backoffice\Http\Requests\UpdateTariffRequest;
use App\Modules\Backoffice\Http\Requests\EstimateRideRequest;
use Illuminate\Validation\ValidationException;

class TariffController extends Controller
{

    private function fmt($t): array
    {
        return [
            'vehicle' => $t->vehicle, 'label' => $t->label,
            'pickup_min' => (int) $t->pickup_min, 'pickup_max' => (int) $t->pickup_max, 'pickup' => (int) $t->pickup,
            'perkm_min' => (int) $t->perkm_min, 'perkm_max' => (int) $t->perkm_max, 'perkm' => (int) $t->perkm,
            'enabled' => (bool) $t->enabled,
        ];
    }

    public function index()
    {
        return response()->json(['data' => DB::table('tariffs')->orderBy('id')->get()->map(fn($t) => $this->fmt($t))]);
    }

    public function update(UpdateTariffRequest $r, string $vehicle)
    {
        $t = DB::table('tariffs')->where('vehicle', $vehicle)->first();
        abort_unless($t, 404, 'Vehicule inconnu');
        $d = $r->validated();
        $upd = [];
        $hist = [];
        foreach (['pickup', 'perkm'] as $f) {
            if (array_key_exists($f, $d)) {
                $min = (int) $t->{$f . '_min'};
                $max = (int) $t->{$f . '_max'};
                if ($d[$f] < $min || $d[$f] > $max) {
                    throw ValidationException::withMessages([$f => "Hors bornes ($min - $max)"]);
                }
                if ((int) $d[$f] !== (int) $t->$f) {
                    $hist[] = [$f, (string) $t->$f, (string) $d[$f]];
                    $upd[$f] = (int) $d[$f];
                }
            }
        }
        if (array_key_exists('enabled', $d) && (bool) $d['enabled'] !== (bool) $t->enabled) {
            $hist[] = ['enabled', $t->enabled ? '1' : '0', $d['enabled'] ? '1' : '0'];
            $upd['enabled'] = (bool) $d['enabled'];
        }
        if ($upd) {
            $upd['updated_at'] = now();
            DB::table('tariffs')->where('vehicle', $vehicle)->update($upd);
            foreach ($hist as [$f, $o, $n]) {
                DB::table('tariff_history')->insert(['vehicle' => $vehicle, 'field' => $f, 'old_value' => $o, 'new_value' => $n, 'changed_by' => $r->user()->id, 'created_at' => now(), 'updated_at' => now()]);
            }
            Util::log($r->user()->id, 'tariff_updated', ['vehicle' => $vehicle, 'changes' => $hist]);
        }
        return response()->json($this->fmt(DB::table('tariffs')->where('vehicle', $vehicle)->first()));
    }

    public function history()
    {
        return response()->json(['data' => DB::table('tariff_history')->orderByDesc('id')->limit(200)->get()]);
    }

    public function estimate(EstimateRideRequest $r)
    {
        $d = $r->validated();
        $t = DB::table('tariffs')->where('vehicle', $d['vehicle'])->first();
        if (!$t->enabled) {
            throw ValidationException::withMessages(['vehicle' => 'Vehicule desactive']);
        }
        $km = (float) $d['km'];
        $price = (int) round($t->pickup + max($km - 1, 0) * $t->perkm);
        return response()->json(['vehicle' => $t->vehicle, 'km' => $km, 'pickup_xof' => (int) $t->pickup, 'perkm_xof' => (int) $t->perkm, 'price_xof' => $price]);
    }

}
