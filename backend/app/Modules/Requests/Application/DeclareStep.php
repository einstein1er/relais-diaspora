<?php
namespace App\Modules\Requests\Application;

use App\Modules\Identity\Infrastructure\Models\User;
use App\Modules\Payment\Domain\PaymentState;
use App\Modules\Requests\Domain\MissionState;
use App\Modules\Requests\Infrastructure\Models\{Mission, MissionStep};
use App\Modules\Requests\Infrastructure\PhotoStorage;
use App\Shared\Events\MissionStepDeclared;
use DomainException;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;

class DeclareStep
{
    public function __construct(private PhotoStorage $photos) {}

    public function handle(User $provider, Mission $m, MissionState $to, ?string $note, ?UploadedFile $photo): MissionStep
    {
        if ($m->provider_id !== $provider->id) throw new DomainException('Acces interdit');
        if (! in_array($to, [MissionState::InProgress, MissionState::ProofUploaded, MissionState::EnRoute], true)) {
            throw new DomainException('Etat non declarable ici');
        }
        // La mission ne demarre que si les fonds sont sequestres
        if ($to === MissionState::InProgress && $m->payment?->state !== PaymentState::Escrowed) {
            throw new DomainException('Fonds non sequestres');
        }
        if ($to === MissionState::ProofUploaded && ! $photo) throw new DomainException('Photo de preuve requise');

        return DB::transaction(function () use ($m, $provider, $to, $note, $photo) {
            $m = Mission::lockForUpdate()->find($m->id);
            $m->state = $m->state->transitionTo($to);   // refuse toute transition non prevue
            $m->save();
            $step = $m->steps()->create(['state' => $to->value, 'declared_by' => $provider->id, 'note' => $note]);
            if ($photo) $step->proofs()->create($this->photos->store($photo));
            event(new MissionStepDeclared($m, $step));
            return $step->load('proofs');
        });
    }
}
