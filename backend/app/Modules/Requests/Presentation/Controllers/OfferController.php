<?php
namespace App\Modules\Requests\Presentation\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Identity\Presentation\Resources\UserPublicResource;
use App\Modules\Requests\Application\{AcceptOffer, SubmitOffer};
use App\Modules\Requests\Infrastructure\Models\{Offer, Request as Req};
use App\Modules\Requests\Presentation\Resources\MissionResource;
use DomainException;
use Illuminate\Http\Request;

class OfferController extends Controller
{
    public function index(Request $r, Req $request)
    {
        abort_unless($request->client_id === $r->user()->id, 403);
        return $request->offers()->with('provider')->get()->map(fn ($o) => [
            'id' => $o->id, 'price_xof' => $o->price_xof, 'delay_hours' => $o->delay_hours,
            'message' => $o->message, 'status' => $o->status, 'provider' => new UserPublicResource($o->provider),
        ]);
    }

    public function store(Request $r, Req $request, SubmitOffer $uc)
    {
        abort_unless($r->user()->role === 'provider', 403);
        $d = $r->validate(['price_xof' => 'required|integer|min:1', 'delay_hours' => 'required|integer|min:1', 'message' => 'nullable|string|max:500']);
        try {
            return response()->json($uc->handle($r->user(), $request, $d['price_xof'], $d['delay_hours'], $d['message'] ?? null), 201);
        } catch (DomainException $e) { return response()->json(['message' => $e->getMessage()], 422); }
    }

    public function accept(Request $r, Offer $offer, AcceptOffer $uc)
    {
        try {
            $m = $uc->handle($r->user(), $offer);
            return response()->json(new MissionResource($m->load(['request','offer','client','provider','steps.proofs','payment'])), 201);
        } catch (DomainException $e) { return response()->json(['message' => $e->getMessage()], 403); }
    }
}
