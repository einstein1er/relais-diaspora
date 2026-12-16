<?php
namespace App\Modules\Requests\Application;

use App\Modules\Identity\Infrastructure\Models\User;
use App\Modules\Requests\Infrastructure\Models\{Offer, Request};
use DomainException;

class SubmitOffer
{
    public function handle(User $provider, Request $req, int $price, int $delayHours, ?string $msg): Offer
    {
        if (! $provider->isApprovedProvider()) throw new DomainException('Compte intervenant non valide');
        if ($req->state !== 'published') throw new DomainException('Demande non ouverte');
        if ($req->budget_cap_xof !== null && $price > $req->budget_cap_xof && $req->type === 'course') {
            throw new DomainException('Offre superieure au budget plafond');
        }
        return Offer::updateOrCreate(
            ['request_id' => $req->id, 'provider_id' => $provider->id],
            ['price_xof' => $price, 'delay_hours' => $delayHours, 'message' => $msg, 'status' => 'pending']
        );
    }
}
