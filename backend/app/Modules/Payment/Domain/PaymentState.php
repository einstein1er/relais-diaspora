<?php
namespace App\Modules\Payment\Domain;

use DomainException;

enum PaymentState: string
{
    case Initiated='initiated'; case AwaitingFunds='awaiting_funds'; case Escrowed='escrowed';
    case PayoutSent='payout_sent'; case AwaitingConfirmation='awaiting_confirmation'; case Closed='closed';
    case Disputed='disputed'; case Refunded='refunded'; case Failed='failed';

    /** @return list<self> */
    public function allowed(): array
    {
        return match ($this) {
            self::Initiated            => [self::AwaitingFunds],
            self::AwaitingFunds        => [self::Escrowed, self::Failed],
            self::Escrowed             => [self::PayoutSent, self::Disputed, self::Refunded],
            self::PayoutSent           => [self::AwaitingConfirmation],
            self::AwaitingConfirmation => [self::Closed, self::Disputed],
            self::Disputed             => [self::Closed, self::Refunded],
            default                    => [],
        };
    }

    public function transitionTo(self $to): self
    {
        if (! in_array($to, $this->allowed(), true)) {
            throw new DomainException("Transition refusee: {$this->value} -> {$to->value}");
        }
        return $to;
    }
}
