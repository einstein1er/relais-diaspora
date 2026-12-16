<?php
use App\Modules\Moderation\Domain\Detector;

it('atteint rappel >= 90 % et precision >= 85 % sur le corpus', function () {
    $rows = array_map('str_getcsv', file(base_path('docs/detection/corpus-60-messages.csv'), FILE_IGNORE_NEW_LINES));
    array_shift($rows);
    $d = new Detector();
    $tp = $fp = $fn = 0;
    foreach ($rows as [$msg, $label]) {
        $flag = $d->analyze($msg)['decision'] !== 'allow';
        if ($label === 'block') $flag ? $tp++ : $fn++;
        elseif ($flag) $fp++;
    }
    $recall = $tp / max($tp + $fn, 1);
    $precision = $tp / max($tp + $fp, 1);
    fwrite(STDERR, sprintf("\nrappel=%.2f precision=%.2f\n", $recall, $precision));
    expect($recall)->toBeGreaterThanOrEqual(0.90)->and($precision)->toBeGreaterThanOrEqual(0.85);
});

it('laisse passer prix, quantites, dates et numeros de commande', function (string $m) {
    expect((new Detector())->analyze($m)['decision'])->toBe('allow');
})->with(['Total 12500 FCFA', '12 bouteilles', 'Livraison le 12/03/2026', 'Commande n° 12345678', 'Order 98765432']);
