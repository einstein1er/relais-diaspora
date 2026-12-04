<?php
namespace App\Modules\Payment\Domain;

use InvalidArgumentException;

/** Montant en entier FCFA (XOF) : pas de flottants. */
final class Money
{
    public function __construct(public readonly int $xof)
    {
        if ($xof <= 0) throw new InvalidArgumentException('Montant invalide');
    }
}
