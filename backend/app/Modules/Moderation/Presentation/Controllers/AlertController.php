<?php
namespace App\Modules\Moderation\Presentation\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Identity\Infrastructure\Models\User;
use App\Modules\Moderation\Infrastructure\Models\Alert;
use Illuminate\Http\Request;

class AlertController extends Controller
{
    public function index()
    {
        return Alert::with('user:id,pseudo,status')->where('status', 'open')->latest('created_at')->get()
            ->map(fn ($a) => ['id' => $a->id, 'type' => $a->type, 'pseudo' => $a->user->pseudo,
                'user_status' => $a->user->status, 'at' => $a->created_at]);
    }
    public function handle(Request $r, Alert $alert)
    {
        $alert->update(['status' => 'handled', 'handled_by' => $r->user()->id, 'handled_at' => now()]);
        return $alert->only(['id', 'status']);
    }
    public function restore(User $user)   // decision humaine apres recidive
    {
        $user->update(['status' => 'active']);
        return ['id' => $user->id, 'status' => 'active'];
    }
}
