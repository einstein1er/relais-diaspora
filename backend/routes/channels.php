<?php
use App\Modules\Requests\Infrastructure\Models\Mission;
use Illuminate\Support\Facades\Broadcast;

Broadcast::channel('mission.{id}', function ($user, $id) {
    $m = Mission::find($id);
    return $m && in_array($user->id, [$m->client_id, $m->provider_id], true);
});
