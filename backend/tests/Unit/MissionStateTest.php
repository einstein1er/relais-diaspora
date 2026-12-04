<?php
use App\Modules\Requests\Domain\MissionState as S;

it('accepte les transitions prevues', function () {
    expect(S::Assigned->transitionTo(S::InProgress))->toBe(S::InProgress)
        ->and(S::EnRoute->transitionTo(S::Delivered))->toBe(S::Delivered);
});

it('refuse toute transition non prevue', function (S $from, S $to) {
    expect(fn () => $from->transitionTo($to))->toThrow(DomainException::class);
})->with([
    [S::Assigned, S::Delivered], [S::InProgress, S::Confirmed], [S::Confirmed, S::Cancelled], [S::Cancelled, S::InProgress],
]);
