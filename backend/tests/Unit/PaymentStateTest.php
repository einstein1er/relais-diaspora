<?php
use App\Modules\Payment\Domain\PaymentState as P;

it('couvre toutes les transitions autorisees', function () {
    foreach (P::cases() as $from) {
        foreach ($from->allowed() as $to) expect($from->transitionTo($to))->toBe($to);
    }
});

it('refuse toutes les transitions non prevues', function () {
    foreach (P::cases() as $from) foreach (P::cases() as $to) {
        if (in_array($to, $from->allowed(), true)) continue;
        expect(fn () => $from->transitionTo($to))->toThrow(DomainException::class);
    }
});

it('ne peut pas cloturer sans passer par la confirmation', function () {
    expect(fn () => P::Escrowed->transitionTo(P::Closed))->toThrow(DomainException::class);
});
