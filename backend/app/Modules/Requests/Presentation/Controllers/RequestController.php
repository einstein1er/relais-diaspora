<?php
namespace App\Modules\Requests\Presentation\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Identity\Presentation\Resources\UserPublicResource;
use App\Modules\Requests\Application\PublishRequest;
use App\Modules\Requests\Infrastructure\Models\Request as Req;
use App\Modules\Requests\Presentation\Requests\PublishRequestRequest;
use Illuminate\Http\Request;

class RequestController extends Controller
{
    private function view(Req $q, bool $owner): array
    {
        return [
            'id' => $q->id, 'type' => $q->type, 'title' => $q->title, 'description' => $q->description,
            'location_text' => $q->location_text, 'budget_cap_xof' => $q->budget_cap_xof,
            'deadline_at' => $q->deadline_at, 'details' => $q->details, 'state' => $q->state,
            'items' => $q->items->map->only(['label', 'quantity']),
            'client' => new UserPublicResource($q->client),
            // adresse jamais exposee ici : seulement dans la mission
            'is_mine' => $owner,
        ];
    }

    public function index(Request $r)
    {
        $q = Req::with(['items', 'client'])->latest();
        if ($r->user()->role === 'client') $q->where('client_id', $r->user()->id);
        else $q->where('state', 'published');
        if ($r->filled('type')) $q->where('type', $r->input('type'));
        return $q->paginate(20)->through(fn ($x) => $this->view($x, $x->client_id === $r->user()->id));
    }

    public function store(PublishRequestRequest $r, PublishRequest $uc)
    {
        return response()->json($this->view($uc->handle($r->user(), $r->validated())->load('client'), true), 201);
    }

    public function show(Request $r, Req $request)
    {
        abort_unless($request->client_id === $r->user()->id || $request->state === 'published'
            || $r->user()->role !== 'client', 403);
        return $this->view($request->load(['items', 'client']), $request->client_id === $r->user()->id);
    }
}
