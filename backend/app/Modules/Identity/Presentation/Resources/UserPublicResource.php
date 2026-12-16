<?php
namespace App\Modules\Identity\Presentation\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

/** Vue publique : JAMAIS d'e-mail ni de telephone. */
class UserPublicResource extends JsonResource
{
    public function toArray($request): array
    {
        return ['id' => $this->id, 'pseudo' => $this->pseudo, 'role' => $this->role];
    }
}
