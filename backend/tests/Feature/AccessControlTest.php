<?php
it('interdit a un tiers de lire mission, chat et paiement', function () {
    $client = makeUser('akouvi'); $koffi = makeUser('koffi', 'provider'); $intrus = makeUser('intrus');
    $m = makeMission($client, $koffi);
    $this->actingAs($intrus);
    $this->getJson("/api/v1/missions/{$m->id}")->assertForbidden();
    $this->getJson("/api/v1/missions/{$m->id}/messages")->assertForbidden();
    $this->postJson("/api/v1/missions/{$m->id}/call-token")->assertForbidden();
});

it('interdit a un client de valider des intervenants', function () {
    $this->actingAs(makeUser('akouvi'))->getJson('/api/v1/providers/pending')->assertForbidden();
});

it('empeche un intervenant non valide de faire une offre', function () {
    $client = makeUser('akouvi');
    $req = \App\Modules\Requests\Infrastructure\Models\Request::create(['client_id' => $client->id, 'type' => 'course', 'title' => 'x']);
    $p = makeUser('ama', 'provider'); $p->providerProfile->update(['validation_status' => 'pending']);
    $this->actingAs($p)->postJson("/api/v1/requests/{$req->id}/offers", ['price_xof' => 1000, 'delay_hours' => 2])->assertStatus(422);
});

it('refuse un second client sur l\'adresse privee (jamais dans la liste)', function () {
    $client = makeUser('akouvi'); $p = makeUser('koffi', 'provider');
    \App\Modules\Requests\Infrastructure\Models\Request::create(['client_id' => $client->id, 'type' => 'house', 'title' => 'Maison', 'address_private' => 'Rue secrete 12']);
    $json = $this->actingAs($p)->getJson('/api/v1/requests')->assertOk()->getContent();
    expect($json)->not->toContain('Rue secrete');
});
