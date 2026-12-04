<?php
namespace App\Modules\Requests\Domain;

use DomainException;

enum MissionState: string
{
    case Assigned='assigned'; case InProgress='in_progress'; case ProofUploaded='proof_uploaded';
    case EnRoute='en_route'; case Delivered='delivered'; case Confirmed='confirmed'; case Cancelled='cancelled';

    /** @return list<self> */
    public function allowed(): array
    {
        return match ($this) {
            self::Assigned      => [self::InProgress, self::Cancelled],
            self::InProgress    => [self::ProofUploaded],
            self::ProofUploaded => [self::EnRoute],
            self::EnRoute       => [self::Delivered],
            self::Delivered     => [self::Confirmed],
            default             => [],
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
