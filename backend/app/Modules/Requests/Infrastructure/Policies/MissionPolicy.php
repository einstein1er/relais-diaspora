<?php
namespace App\Modules\Requests\Infrastructure\Policies;

use App\Modules\Identity\Infrastructure\Models\User;
use App\Modules\Requests\Infrastructure\Models\Mission;

class MissionPolicy
{
    /** Seuls le client et l'intervenant de la mission (par objet). */
    public function participate(User $u, Mission $m): bool
    {
        return in_array($u->id, [$m->client_id, $m->provider_id], true);
    }
    public function asClient(User $u, Mission $m): bool { return $u->id === $m->client_id; }
    public function asProvider(User $u, Mission $m): bool { return $u->id === $m->provider_id; }
    public function manage(User $u): bool { return in_array($u->role, ['manager', 'admin'], true); }
}
