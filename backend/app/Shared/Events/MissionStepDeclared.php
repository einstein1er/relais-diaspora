<?php
namespace App\Shared\Events;

use App\Modules\Requests\Infrastructure\Models\{Mission, MissionStep};
use Illuminate\Broadcasting\{InteractsWithSockets, PrivateChannel};
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;

/** Frise en temps reel via Reverb (canal prive de la mission). */
class MissionStepDeclared implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets;
    public function __construct(public Mission $mission, public MissionStep $step) {}
    public function broadcastOn(): array { return [new PrivateChannel('mission.'.$this->mission->id)]; }
    public function broadcastWith(): array
    {
        return ['mission_id' => $this->mission->id, 'state' => $this->step->state, 'at' => now()->toIso8601String()];
    }
}
