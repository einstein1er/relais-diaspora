<?php

namespace App\Modules\Backoffice\Http\Controllers;

use App\Modules\Backoffice\Support\Util;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\DB;
use App\Modules\Backoffice\Http\Requests\UpdateCommissionRequest;
use Illuminate\Validation\ValidationException;

class CommissionController extends Controller
{

    public function show()
    {
        $c = Util::commission();
        return response()->json(['platform_pct' => (float) $c->platform_pct, 'provider_pct' => (float) $c->provider_pct]);
    }

    public function update(UpdateCommissionRequest $r)
    {
        $d = $r->validated();
        if (abs($d['platform_pct'] + $d['provider_pct'] - 100) > 0.001) {
            throw ValidationException::withMessages(['platform_pct' => 'platform_pct + provider_pct doit egaler 100']);
        }
        DB::table('commission_configs')->where('id', Util::commission()->id)->update([
            'platform_pct' => $d['platform_pct'], 'provider_pct' => $d['provider_pct'], 'updated_at' => now(),
        ]);
        Util::log($r->user()->id, 'commission_updated', $d);
        return $this->show();
    }

}
