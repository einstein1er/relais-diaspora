<?php
use App\Modules\Payment\Infrastructure\HmacVerifier;

it('verifie signature et horodatage', function () {
    $h = new HmacVerifier(); $ts = time(); $sig = $h->sign('{"a":1}', $ts, 's3cret');
    expect($h->verify('{"a":1}', $sig, $ts, 's3cret'))->toBeTrue()
        ->and($h->verify('{"a":2}', $sig, $ts, 's3cret'))->toBeFalse()
        ->and($h->verify('{"a":1}', $h->sign('{"a":1}', $ts - 900, 's3cret'), $ts - 900, 's3cret'))->toBeFalse();
});
