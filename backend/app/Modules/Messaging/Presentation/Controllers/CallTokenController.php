<?php
namespace App\Modules\Messaging\Presentation\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Messaging\Infrastructure\LiveKitTokenFactory;
use App\Modules\Requests\Infrastructure\Models\Mission;
use Illuminate\Http\Request;

class CallTokenController extends Controller
{
    public function issue(Request $r, Mission $mission, LiveKitTokenFactory $f)
    {
        $this->authorize('participate', $mission);    // seuls les participants
        abort_if($r->user()->status === 'restricted', 403);
        return [
            'url' => config('livekit.url'),
            'token' => $f->make($r->user()->pseudo, "mission-{$mission->id}"),
            'expires_in' => config('livekit.ttl'),
        ];
    }
}
