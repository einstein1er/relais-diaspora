<?php
namespace App\Modules\Requests\Application;

use App\Modules\Identity\Infrastructure\Models\User;
use App\Modules\Requests\Domain\DeliveryCode;
use App\Modules\Requests\Infrastructure\Models\{Mission, Offer};
use DomainException;
use Illuminate\Support\Facades\{Crypt, DB, Hash};

class AcceptOffer
{
    public function handle(User $client, Offer $offer): Mission
    {
        return DB::transaction(function () use ($client, $offer) {
            $req = $offer->request()->lockForUpdate()->first();
            if ($req->client_id !== $client->id) throw new DomainException('Acces interdit');
            if ($req->state !== 'published') throw new DomainException('Demande deja attribuee');

            $code = DeliveryCode::generate();
            $offer->update(['status' => 'accepted']);
            $req->offers()->where('id', '!=', $offer->id)->update(['status' => 'rejected']);
            $req->update(['state' => 'assigned']);

            event(new \App\Shared\Events\OfferAccepted($offer));
            return Mission::create([
                'request_id' => $req->id, 'offer_id' => $offer->id,
                'client_id' => $client->id, 'provider_id' => $offer->provider_id,
                'delivery_code_hash' => Hash::make($code),
                'delivery_code_enc' => Crypt::encryptString($code),
            ]);
        });
    }
}
