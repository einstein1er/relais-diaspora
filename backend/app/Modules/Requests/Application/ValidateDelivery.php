<?php
namespace App\Modules\Requests\Application;

use App\Modules\Identity\Infrastructure\Models\User;
use App\Modules\Requests\Domain\MissionState;
use App\Modules\Requests\Infrastructure\Models\Mission;
use DomainException;
use Illuminate\Support\Facades\{DB, Hash};

class ValidateDelivery
{
    public function handle(User $provider, Mission $m, string $code): Mission
    {
        if ($m->provider_id !== $provider->id) throw new DomainException('Acces interdit');
        return DB::transaction(function () use ($m, $code, $provider) {
            $m = Mission::lockForUpdate()->find($m->id);
            if ($m->delivery_code_used_at || ! Hash::check($code, $m->delivery_code_hash)) {
                throw new DomainException('Code invalide ou deja utilise');   // usage unique
            }
            $m->state = $m->state->transitionTo(MissionState::Delivered);
            $m->delivery_code_used_at = now();
            $m->save();
            $m->steps()->create(['state' => 'delivered', 'declared_by' => $provider->id]);
            return $m;
        });
    }
}
