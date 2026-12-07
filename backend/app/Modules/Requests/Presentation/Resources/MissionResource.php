<?php
namespace App\Modules\Requests\Presentation\Resources;

use App\Modules\Identity\Presentation\Resources\UserPublicResource;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Crypt;

class MissionResource extends JsonResource
{
    public function toArray($request): array
    {
        $isClient = $request->user()?->id === $this->client_id;
        return [
            'id' => $this->id,
            'state' => $this->state?->value ?? $this->state,
            'request' => [
                'id' => $this->request->id, 'type' => $this->request->type, 'title' => $this->request->title,
                'location_text' => $this->request->location_text,
                // F4 : adresse visible seulement apres choix (la mission existe = choix fait)
                'address' => $this->request->address_private,
            ],
            'client' => new UserPublicResource($this->client),
            'provider' => new UserPublicResource($this->provider),
            'price_xof' => $this->offer->price_xof,
            'delivery_code' => ($isClient && $this->state?->value === 'in_progress' && ! $this->delivery_code_used_at) ? Crypt::decryptString($this->delivery_code_enc) : null,
            'steps' => $this->steps->map(fn ($s) => [
                'state' => $s->state, 'note' => $s->note, 'at' => $s->created_at,
                'proofs' => $s->proofs->map(fn ($p) => ['id' => $p->id, 'url' => url("/api/v1/proofs/{$p->id}")]),
            ]),
            'payment_state' => $this->payment?->state?->value ?? $this->payment?->state,
        ];
    }
}
