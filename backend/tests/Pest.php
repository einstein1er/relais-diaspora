<?php
use Tests\TestCase;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(TestCase::class)->in('Unit', 'Feature');
uses(RefreshDatabase::class)->in('Feature');

function makeUser(string $pseudo, string $role = 'client', string $status = 'active'): \App\Modules\Identity\Infrastructure\Models\User
{
    $u = \App\Modules\Identity\Infrastructure\Models\User::create([
        'pseudo' => $pseudo, 'email' => "$pseudo@t.test", 'phone' => '+22890'.random_int(100000, 999999),
        'password' => 'password123', 'role' => $role, 'status' => $status,
    ]);
    if ($role === 'provider') {
        \App\Modules\Identity\Infrastructure\Models\ProviderProfile::create(['user_id' => $u->id, 'kind' => 'courier', 'validation_status' => 'approved']);
    }
    return $u;
}

/** Cree demande + offre acceptee => mission. */
function makeMission($client, $provider): \App\Modules\Requests\Infrastructure\Models\Mission
{
    $req = \App\Modules\Requests\Infrastructure\Models\Request::create(['client_id' => $client->id, 'type' => 'course', 'title' => 'Provisions', 'budget_cap_xof' => 30000]);
    $offer = \App\Modules\Requests\Infrastructure\Models\Offer::create(['request_id' => $req->id, 'provider_id' => $provider->id, 'price_xof' => 25000, 'delay_hours' => 24]);
    return app(\App\Modules\Requests\Application\AcceptOffer::class)->handle($client, $offer);
}
