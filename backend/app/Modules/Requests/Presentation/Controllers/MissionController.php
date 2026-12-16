<?php
namespace App\Modules\Requests\Presentation\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Requests\Application\{DeclareStep, ValidateDelivery};
use App\Modules\Requests\Domain\MissionState;
use App\Modules\Requests\Infrastructure\Models\{Mission, Proof};
use App\Modules\Requests\Presentation\Resources\MissionResource;
use DomainException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use InvalidArgumentException;

class MissionController extends Controller
{
    private array $with = ['request', 'offer', 'client', 'provider', 'steps.proofs', 'payment'];

    public function index(Request $r)
    {
        $u = $r->user();
        return MissionResource::collection(
            Mission::with($this->with)->where(fn ($q) => $q->where('client_id', $u->id)->orWhere('provider_id', $u->id))->latest()->get()
        );
    }

    public function show(Request $r, Mission $mission)
    {
        $this->authorize('participate', $mission);
        return new MissionResource($mission->load($this->with));
    }

    public function declareStep(Request $r, Mission $mission, DeclareStep $uc)
    {
        $this->authorize('asProvider', $mission);
        $d = $r->validate(['state' => 'required|in:in_progress,proof_uploaded,en_route', 'note' => 'nullable|string|max:300', 'photo' => 'nullable|file|max:5120']);
        try {
            $uc->handle($r->user(), $mission, MissionState::from($d['state']), $d['note'] ?? null, $r->file('photo'));
        } catch (DomainException|InvalidArgumentException $e) { return response()->json(['message' => $e->getMessage()], 422); }
        return new MissionResource($mission->fresh($this->with));
    }

    public function deliver(Request $r, Mission $mission, ValidateDelivery $uc)
    {
        $this->authorize('asProvider', $mission);
        $d = $r->validate(['code' => 'required|string|size:6']);
        try { $uc->handle($r->user(), $mission, $d['code']); }
        catch (DomainException $e) { return response()->json(['message' => $e->getMessage()], 422); }
        return new MissionResource($mission->fresh($this->with));
    }

    public function cancel(Request $r, Mission $mission)
    {
        $this->authorize('asClient', $mission);
        try {
            $mission->state = $mission->state->transitionTo(MissionState::Cancelled);
            $mission->save();
        } catch (DomainException $e) { return response()->json(['message' => $e->getMessage()], 422); }
        // Si fonds sequestres : remboursement via Payment (voir CancelRefund dans Payment)
        event(new \App\Shared\Events\MissionCancelled($mission));
        return new MissionResource($mission->fresh($this->with));
    }

    public function proof(Request $r, Proof $proof)
    {
        $m = Mission::whereHas('steps', fn ($q) => $q->where('id', $proof->step_id))->firstOrFail();
        $this->authorize('participate', $m);
        return Storage::disk('local')->response($proof->path);   // servi apres controle des droits
    }
}
