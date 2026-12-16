<?php
namespace App\Modules\Messaging\Presentation\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Messaging\Application\SendMessage;
use App\Modules\Requests\Infrastructure\Models\Mission;
use DomainException;
use Illuminate\Http\Request;

class MessageController extends Controller
{
    public function index(Mission $mission)
    {
        $this->authorize('participate', $mission);
        return $mission->messages()->with('sender:id,pseudo')->orderBy('id')->get()->map(fn ($m) => [
            'id' => $m->id, 'sender' => $m->sender->pseudo, 'body' => $m->body, 'masked' => $m->was_masked, 'at' => $m->created_at,
        ]);
    }

    public function store(Request $r, Mission $mission, SendMessage $uc)
    {
        $this->authorize('participate', $mission);
        $d = $r->validate(['body' => 'required|string|max:1000']);
        try {
            $res = $uc->handle($r->user(), $mission, $d['body']);
        } catch (DomainException $e) { return response()->json(['message' => $e->getMessage()], 403); }
        return response()->json([
            'id' => $res['message']->id, 'body' => $res['message']->body, 'masked' => $res['message']->was_masked,
            'warning' => $res['warning'],
        ], 201);
    }
}
