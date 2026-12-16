<?php
namespace App\Modules\Identity\Presentation\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

/** Vue de soi-meme uniquement (GET /auth/me). */
class UserSelfResource extends JsonResource
{
    public function toArray($request): array
    {
        return [
            'id' => $this->id, 'pseudo' => $this->pseudo, 'role' => $this->role, 'status' => $this->status,
            'email' => $this->email, 'phone' => $this->phone, 'timezone' => $this->timezone,
            'phone_verified' => (bool) $this->phone_verified_at,
        ];
    }
}
