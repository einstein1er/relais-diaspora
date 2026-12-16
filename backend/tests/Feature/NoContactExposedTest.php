<?php
it('ne renvoie jamais email ni telephone d\'un autre utilisateur', function () {
    $client = makeUser('akouvi'); $koffi = makeUser('koffi', 'provider');
    $m = makeMission($client, $koffi);
    $this->actingAs($client);
    foreach (["/api/v1/missions/{$m->id}", '/api/v1/missions', "/api/v1/missions/{$m->id}/messages"] as $url) {
        $json = $this->getJson($url)->assertOk()->getContent();
        expect($json)->not->toContain($koffi->email)->not->toContain($koffi->phone);
    }
    $this->actingAs($koffi);
    $json = $this->getJson("/api/v1/missions/{$m->id}")->assertOk()->getContent();
    expect($json)->not->toContain($client->email)->not->toContain($client->phone);
});
