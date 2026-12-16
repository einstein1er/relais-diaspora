<?php
it('masque un numero, alerte sur contournement et restreint apres 3 detections', function () {
    $client = makeUser('akouvi'); $koffi = makeUser('koffi', 'provider');
    $m = makeMission($client, $koffi);
    $this->actingAs($client);
    $r = $this->postJson("/api/v1/missions/{$m->id}/messages", ['body' => 'Appelle-moi au 90 12 34 56'])->assertCreated();
    expect($r->json('body'))->toBe('[contact masqué]')->and($r->json('warning'))->not->toBeNull();
    $this->postJson("/api/v1/missions/{$m->id}/messages", ['body' => 'on continue hors de l\'appli'])->assertCreated();
    expect(\App\Modules\Moderation\Infrastructure\Models\Alert::where('user_id', $client->id)->count())->toBeGreaterThan(0);
    $this->postJson("/api/v1/missions/{$m->id}/messages", ['body' => 'mon whatsapp'])->assertCreated();
    expect($client->fresh()->status)->toBe('restricted');
    $this->postJson("/api/v1/missions/{$m->id}/messages", ['body' => 'bonjour'])->assertForbidden();
});

it('laisse passer un message legitime', function () {
    $client = makeUser('akouvi'); $m = makeMission($client, makeUser('koffi', 'provider'));
    $r = $this->actingAs($client)->postJson("/api/v1/missions/{$m->id}/messages", ['body' => 'Total 12500 FCFA, livraison demain'])->assertCreated();
    expect($r->json('masked'))->toBeFalse();
});
