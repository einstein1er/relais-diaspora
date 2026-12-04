<?php
use App\Modules\Payment\Infrastructure\Models\{LedgerEntry, Payment};

beforeEach(function () {
    config(['payment.webhook_secret' => 'test-secret', 'payment.otp_fixed' => '000000']);
    $this->client = makeUser('akouvi'); $this->koffi = makeUser('koffi', 'provider');
    $this->mission = makeMission($this->client, $this->koffi);
});

function pay($t): Payment {
    $id = $t->actingAs($t->client)->postJson('/api/v1/payments', ['mission_id' => $t->mission->id, 'idempotency_key' => 'k1'])->assertCreated()->json('id');
    return Payment::find($id);
}

it('un double clic ne cree qu\'un paiement', function () {
    pay($this); pay($this);
    expect(Payment::count())->toBe(1);
});

it('un webhook rejoue ne produit qu\'un seul effet', function () {
    $p = pay($this);
    $r = $this->postJson("/api/v1/simulator/{$p->id}/replay")->assertOk();
    expect($r->json('results'))->toBe(['ok', 'duplicate'])
        ->and(LedgerEntry::where('payment_id', $p->id)->where('type', 'escrowed')->count())->toBe(1);
});

it('refuse un webhook mal signe', function () {
    $p = pay($this);
    $this->postJson('/api/v1/webhooks/psp', ['event_id' => 'x', 'payment_id' => $p->id, 'status' => 'succeeded'],
        ['X-Signature' => 'faux', 'X-Timestamp' => time()])->assertUnauthorized();
});

it('deroule une course complete jusqu\'a la cloture avec double confirmation', function () {
    $p = pay($this);
    $this->postJson("/api/v1/simulator/{$p->id}/success")->assertOk();
    $this->actingAs($this->koffi);
    $mid = $this->mission->id;
    $this->postJson("/api/v1/missions/$mid/steps", ['state' => 'in_progress'])->assertOk();
    $this->post("/api/v1/missions/$mid/steps", ['state' => 'proof_uploaded', 'photo' => \Illuminate\Http\UploadedFile::fake()->image('recu.jpg')], ['Accept' => 'application/json'])->assertOk();
    $this->postJson("/api/v1/missions/$mid/steps", ['state' => 'en_route'])->assertOk();

    $code = \Illuminate\Support\Facades\Crypt::decryptString($this->mission->fresh()->delivery_code_enc);
    $this->postJson("/api/v1/missions/$mid/deliver", ['code' => '999999'])->assertStatus(422);
    $this->postJson("/api/v1/missions/$mid/deliver", ['code' => $code])->assertOk();
    $this->postJson("/api/v1/missions/$mid/deliver", ['code' => $code])->assertStatus(422);   // usage unique

    // le paiement ne se cloture pas tant que les deux n'ont pas confirme
    $this->postJson("/api/v1/payments/{$p->id}/confirm", ['otp' => '000000'])->assertStatus(422);
    $this->actingAs($this->client)->postJson("/api/v1/payments/{$p->id}/confirm", ['otp' => '000000'])->assertOk();
    expect($p->fresh()->state->value)->toBe('awaiting_confirmation');
    $this->actingAs($this->koffi)->postJson("/api/v1/payments/{$p->id}/confirm", ['otp' => '000000'])->assertOk();
    expect($p->fresh()->state->value)->toBe('closed');
});

it('la mission ne demarre pas sans fonds sequestres', function () {
    pay($this);
    $this->actingAs($this->koffi)->postJson("/api/v1/missions/{$this->mission->id}/steps", ['state' => 'in_progress'])->assertStatus(422);
});

it('litige : le responsable rembourse et la decision est tracee', function () {
    $p = pay($this);
    $this->postJson("/api/v1/simulator/{$p->id}/success");
    $d = $this->actingAs($this->client)->postJson("/api/v1/payments/{$p->id}/dispute", ['reason' => 'Rien recu'])->assertCreated()->json('id');
    $mgr = makeUser('mgr', 'manager');
    $this->actingAs($mgr)->postJson("/api/v1/disputes/$d/resolve", ['decision' => 'refund', 'note' => 'ok'])->assertOk();
    expect($p->fresh()->state->value)->toBe('refunded')
        ->and(\App\Modules\Payment\Infrastructure\Models\Dispute::find($d)->decided_by)->toBe($mgr->id);
});

it('le journal est en ajout seul', function () {
    $p = pay($this);
    LedgerEntry::where('payment_id', $p->id)->update(['amount_xof' => 1]);
    expect(LedgerEntry::where('payment_id', $p->id)->where('amount_xof', 1)->count())->toBe(0);
})->skip(fn () => config('database.default') !== 'pgsql', 'Regle PostgreSQL uniquement');
